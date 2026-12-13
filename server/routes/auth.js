const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Institution = require('../models/Institution');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const makeToken = (u) =>
  jwt.sign(
    { id: u._id, role: u.role, name: u.name, institutionId: u.institutionId, bureau: u.bureau },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, role: u.role, institutionId: u.institutionId, bureau: u.bureau,
});

// POST /api/auth/register  (institutions only)
router.post('/register', async (req, res) => {
  try {
    const { institutionName, institutionId, contactName, email, password, city, state } = req.body;
    if (!institutionName || !institutionId || !contactName || !email || !password) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });

    const id = institutionId.trim().toUpperCase();
    if (await User.findOne({ email: email.toLowerCase().trim() })) {
      return res.status(400).json({ error: 'This email is already registered' });
    }
    if (await User.findOne({ institutionId: id, role: 'institution' })) {
      return res.status(400).json({ error: 'This institution ID already has an account' });
    }

    // Create the institution record if AICTE's list doesn't have it yet
    await Institution.updateOne(
      { institutionId: id },
      { $setOnInsert: { institutionId: id, name: institutionName.trim(), city, state } },
      { upsert: true }
    );

    const user = await User.create({
      name: contactName.trim(),
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: 'institution',
      institutionId: id,
    });

    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
    // Same message for both failures, so attackers can't tell which was wrong
    if (!user || !(await bcrypt.compare(password || '', user.passwordHash))) {
      return res.status(401).json({ error: 'Incorrect email or password' });
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(401).json({ error: 'Account no longer exists' });
  res.json(publicUser(user));
});

module.exports = router;