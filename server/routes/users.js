const express = require('express');
const User = require('../models/User');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireRole('officer', 'admin'));

// GET /api/users/officers?bureau=RB  (names only, for the "Assign to" dropdown)
router.get('/officers', async (req, res) => {
  try {
    const filter = { role: 'officer' };
    if (req.query.bureau) filter.bureau = req.query.bureau;
    const officers = await User.find(filter, 'name bureau').sort({ name: 1 }).lean();
    res.json(officers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;