const express = require('express');
const AuditLog = require('../models/AuditLog');
const Complaint = require('../models/Complaint');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/notifications  (recent updates on cases this person may see)
router.get('/', async (req, res) => {
  try {
    let caseFilter = {};
    if (req.user.role === 'institution') caseFilter = { institutionId: req.user.institutionId };
    else if (req.user.role === 'officer') caseFilter = { bureau: req.user.bureau };

    const cases = await Complaint.find(caseFilter, 'caseId').lean();
    const ids = cases.map((c) => c.caseId);

    const logs = await AuditLog.find({
      caseId: { $in: ids },
      actor: { $ne: req.user.name }, // your own actions are not news to you
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json(
      logs.map((l) => ({
        id: l._id,
        caseId: l.caseId,
        action: l.action,
        from: l.from,
        to: l.to,
        // Institutions see the update, not internal reasons
        reason: req.user.role === 'institution' ? undefined : l.reason,
        actor: req.user.role === 'institution' ? 'AICTE' : l.actor,
        createdAt: l.createdAt,
      }))
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;