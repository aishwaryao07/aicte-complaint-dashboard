const mongoose = require('mongoose');

const attachmentSchema = new mongoose.Schema({
  data: { type: Buffer, required: true },
  mimeType: String,
  originalName: String,
  size: Number,
}, { timestamps: true });

module.exports = mongoose.model('Attachment', attachmentSchema);