const express = require('express');
const Complaint = require('../models/Complaint');
const Institution = require('../models/Institution');
const AuditLog = require('../models/AuditLog');
const Attachment = require('../models/Attachment');
const { findRelated } = require('../services/relatedCases');
const { CATEGORIES, CATEGORY_TO_BUREAU, CLOSED, nextCaseId } = require('../services/caseRules');
const { requireAuth, requireRole } = require('../middleware/auth');
const { uploadFiles } = require('../middleware/upload');

const router = express.Router();
router.use(requireAuth); // every route below needs a login

// "Overdue" is computed, never stored
const withOverdue = (c) => ({
  ...c,
  isOverdue: !!c.dueDate && new Date(c.dueDate) < new Date() && !CLOSED.includes(c.status),
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Institutions may only see their own complaints
const canView = (user, c) => user.role !== 'institution' || c.institutionId === user.institutionId;

// Adds institutionName to each complaint
async function withNames(list) {
  const ids = [...new Set(list.map((c) => c.institutionId))];
  const insts = await Institution.find({ institutionId: { $in: ids } }).lean();
  const names = Object.fromEntries(insts.map((i) => [i.institutionId, i.name]));
  return list.map((c) => ({ ...c, institutionName: names[c.institutionId] || c.institutionId }));
}

// GET /api/complaints  (filters: institutionId, bureau, status, category, priority, search)
router.get('/', async (req, res) => {
  try {
    const { institutionId, bureau, status, category, priority, search } = req.query;
    const filter = {};
    if (institutionId) filter.institutionId = institutionId;
    if (bureau) filter.bureau = bureau;
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (priority) filter.priority = priority;

    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      const byName = await Institution.find({ name: rx }, 'institutionId').lean();
      filter.$or = [
        { caseId: rx },
        { description: rx },
        { institutionId: rx },
        { institutionId: { $in: byName.map((i) => i.institutionId) } },
      ];
    }

    // An institution always sees only its own cases, whatever the URL says
    if (req.user.role === 'institution') filter.institutionId = req.user.institutionId;

    const complaints = await Complaint.find(filter).sort({ updatedAt: -1 }).lean();
    res.json(await withNames(complaints.map(withOverdue)));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/complaints  (institutions submit a new complaint, with optional files)
// Accepts multipart form data (with files) or plain JSON (without files)
router.post('/', requireRole('institution'), uploadFiles, async (req, res) => {
  const files = req.files || [];
  let saved = [];
  try {
    const { category, description, priority } = req.body;

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'Please choose a valid category' });
    }
    if (!description || description.trim().length < 20) {
      return res.status(400).json({ error: 'Please describe the complaint in at least 20 characters' });
    }

    // Files are stored in MongoDB, so they survive redeploys
    saved = await Attachment.insertMany(
      files.map((f) => ({ data: f.buffer, mimeType: f.mimetype, originalName: f.originalname, size: f.size }))
    );
    const attachments = saved.map((a) => ({
      originalName: a.originalName,
      filename: String(a._id), // the Attachment id
      mimeType: a.mimeType,
      size: a.size,
    }));

    let complaint;
    for (let i = 0; i < 5 && !complaint; i++) {
      try {
        complaint = await Complaint.create({
          caseId: await nextCaseId(),
          institutionId: req.user.institutionId, // taken from the login, never from the form
          bureau: CATEGORY_TO_BUREAU[category],
          category,
          description: description.trim(),
          priority: ['Low', 'Medium', 'High'].includes(priority) ? priority : 'Medium',
          status: 'New',
          assignedTo: 'Unassigned',
          dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days
          submittedBy: req.user.name,
          attachments,
        });
      } catch (err) {
        if (err.code !== 11000) throw err; // duplicate ID because two people submitted at once: retry
      }
    }
    if (!complaint) {
      await Attachment.deleteMany({ _id: { $in: saved.map((a) => a._id) } });
      return res.status(500).json({ error: 'Could not create the complaint, please try again' });
    }

    await AuditLog.create({
      caseId: complaint.caseId,
      action: 'CREATED',
      to: 'New',
      reason: `Submitted by ${req.user.name}${attachments.length ? ` with ${attachments.length} attachment(s)` : ''}`,
      actor: req.user.name,
    });

    res.status(201).json(withOverdue(complaint.toObject()));
  } catch (err) {
    if (saved.length) await Attachment.deleteMany({ _id: { $in: saved.map((a) => a._id) } });
    res.status(500).json({ error: err.message });
  }
});

// GET /api/complaints/:caseId
router.get('/:caseId', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ caseId: req.params.caseId }).lean();
    if (!complaint || !canView(req.user, complaint)) return res.status(404).json({ error: 'Case not found' });
    const [withName] = await withNames([withOverdue(complaint)]);
    res.json(withName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/complaints/:caseId/files/:filename  (download an attachment)
router.get('/:caseId/files/:filename', async (req, res) => {
  try {
    const complaint = await Complaint.findOne({ caseId: req.params.caseId }).lean();
    if (!complaint || !canView(req.user, complaint)) return res.status(404).json({ error: 'File not found' });

    // Only files recorded on this complaint can be downloaded
    const file = complaint.attachments.find((a) => a.filename === req.params.filename);
    if (!file) return res.status(404).json({ error: 'File not found' });

    const doc = await Attachment.findById(file.filename);
    if (!doc) return res.status(404).json({ error: 'File is no longer available' });

    res.set({
      'Content-Type': doc.mimeType,
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(doc.originalName)}`,
      'Content-Length': doc.data.length,
    });
    res.send(doc.data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/complaints/:caseId/related  (officers and admins only)
router.get('/:caseId/related', requireRole('officer', 'admin'), async (req, res) => {
  try {
    const related = await findRelated(req.params.caseId);
    if (!related) return res.status(404).json({ error: 'Case not found' });
    res.json(related);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/complaints/:caseId/status  (status change and/or handoff, reason required)
router.patch('/:caseId/status', requireRole('officer', 'admin'), async (req, res) => {
  try {
    const { status, reason, assignedTo, bureau } = req.body;
    const actor = req.user.name; // from the login, not from the request

    if (!reason || !reason.trim()) return res.status(400).json({ error: 'A reason is required' });
    if (!status && !assignedTo && !bureau) return res.status(400).json({ error: 'Nothing to update' });

    const validStatuses = Complaint.schema.path('status').enumValues;
    const validBureaus = Complaint.schema.path('bureau').enumValues;
    if (status && !validStatuses.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    if (bureau && !validBureaus.includes(bureau)) return res.status(400).json({ error: 'Invalid bureau' });

    const complaint = await Complaint.findOne({ caseId: req.params.caseId });
    if (!complaint) return res.status(404).json({ error: 'Case not found' });

    // Officers may change only cases in their own Bureau
    if (req.user.role === 'officer' && complaint.bureau !== req.user.bureau) {
      return res.status(403).json({ error: `This case belongs to ${complaint.bureau}. Only that Bureau can change it.` });
    }

    const logs = [];

    if (status && status !== complaint.status) {
      logs.push({ caseId: complaint.caseId, action: 'STATUS_CHANGE', from: complaint.status, to: status, reason, actor });
      complaint.status = status;
    }

    const newBureau = bureau || complaint.bureau;
    const newOwner = assignedTo || complaint.assignedTo;
    if (newBureau !== complaint.bureau || newOwner !== complaint.assignedTo) {
      logs.push({
        caseId: complaint.caseId,
        action: 'HANDOFF',
        from: `${complaint.bureau} / ${complaint.assignedTo}`,
        to: `${newBureau} / ${newOwner}`,
        reason,
        actor,
      });
      complaint.bureau = newBureau;
      complaint.assignedTo = newOwner;
    }

    if (logs.length === 0) return res.status(400).json({ error: 'No changes to apply' });

    await complaint.save();
    await AuditLog.insertMany(logs);
    res.json(withOverdue(complaint.toObject()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/complaints/:caseId/audit  (officers and admins only, oldest first)
router.get('/:caseId/audit', requireRole('officer', 'admin'), async (req, res) => {
  try {
    const logs = await AuditLog.find({ caseId: req.params.caseId }).sort({ createdAt: 1 }).lean();
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/complaints/:caseId/links  (confirm or reject a suggested relationship)
// POST /api/complaints/:caseId/links  (confirm or reject a suggested relationship)
// POST /api/complaints/:caseId/links  (confirm or reject a suggested relationship)
// POST /api/complaints/:caseId/links  (confirm or reject a suggested relationship)
router.post('/:caseId/links', requireRole('officer', 'admin'), async (req, res) => {
  try {
    const { relatedCaseId, decision, reason } = req.body;
    const actor = req.user.name;

    if (!relatedCaseId || !decision) return res.status(400).json({ error: 'relatedCaseId and decision are required' });
    if (!['Confirmed', 'Rejected'].includes(decision)) return res.status(400).json({ error: 'decision must be Confirmed or Rejected' });
    if (!reason || !reason.trim()) return res.status(400).json({ error: 'A reason is required' });
    if (relatedCaseId === req.params.caseId) return res.status(400).json({ error: 'A case cannot be linked to itself' });

    const [a, b] = await Promise.all([
      Complaint.findOne({ caseId: req.params.caseId }),
      Complaint.findOne({ caseId: relatedCaseId }),
    ]);
    if (!a || !b) return res.status(404).json({ error: 'Case not found' });

    // Officers may confirm or reject links only when both cases are in their own Bureau
    if (req.user.role === 'officer' && a.bureau !== req.user.bureau) {
      return res.status(403).json({
        error: `This case belongs to ${a.bureau}. Only that Bureau can confirm or reject its links.`,
      });
    }
    if (req.user.role === 'officer' && b.bureau !== req.user.bureau) {
      return res.status(403).json({
        error: `The related case belongs to ${b.bureau}. Both cases must be in your Bureau.`,
      });
    }

    // Store the decision on both cases so each one shows the link
    const setLink = (doc, otherId) => {
      const existing = doc.relatedCases.find((r) => r.caseId === otherId);
      if (existing) {
        existing.reviewStatus = decision;
        existing.reason = reason;
      } else {
        doc.relatedCases.push({ caseId: otherId, reviewStatus: decision, reason });
      }
    };
    setLink(a, b.caseId);
    setLink(b, a.caseId);
    await Promise.all([a.save(), b.save()]);

    const action = decision === 'Confirmed' ? 'LINK_CONFIRMED' : 'LINK_REJECTED';
    await AuditLog.insertMany([
      { caseId: a.caseId, action, from: a.caseId, to: b.caseId, reason, actor },
      { caseId: b.caseId, action, from: b.caseId, to: a.caseId, reason, actor },
    ]);

    res.json(withOverdue(a.toObject()));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;