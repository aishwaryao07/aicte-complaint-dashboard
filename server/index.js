require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add it to server/.env');
  process.exit(1);
}
if (!process.env.MONGO_URI) {
  console.error('MONGO_URI is missing. Add it to server/.env');
  process.exit(1);
}

// Allowed browser origins. Locally this is the Vite dev server.
// In production set CLIENT_URL to your site (several URLs can be separated by commas).
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim().replace(/\/$/, ''))
  .filter(Boolean);

const app = express();
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/complaints', require('./routes/complaints'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/institutions', require('./routes/institutions'));
app.use('/api/notifications', require('./routes/notifications'));

const PORT = process.env.PORT || 5001;

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
  })
  .catch((err) => {
    console.error('DB connection failed:', err.message);
    process.exit(1);
  });