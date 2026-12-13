const Complaint = require('../models/Complaint');

// Which Bureau receives a complaint, based on its category
const CATEGORY_TO_BUREAU = {
  'Regulatory compliance': 'RB',
  'Approval-related issue': 'RB',
  'Student grievance': 'PGRC',
  'Fee-related grievance': 'PGRC',
  'Other': 'OTHER',
};

const CATEGORIES = Object.keys(CATEGORY_TO_BUREAU);

// Statuses that count as finished (not "open")
const CLOSED = ['Resolved', 'Closed'];

async function nextCaseId() {
  const all = await Complaint.find({}, 'caseId').lean();
  const max = all.reduce(
    (m, c) => Math.max(m, parseInt(c.caseId.replace(/\D/g, ''), 10) || 0),
    1000
  );
  return `AI-${max + 1}`;
}

module.exports = { CATEGORY_TO_BUREAU, CATEGORIES, CLOSED, nextCaseId };