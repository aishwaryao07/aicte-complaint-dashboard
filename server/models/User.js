const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['institution', 'officer', 'admin'], required: true },
  institutionId: String,                                   // institution users only
  bureau: { type: String, enum: ['RB', 'PGRC', 'OTHER'] }, // officer users only
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);