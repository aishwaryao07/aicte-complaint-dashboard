const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Allowed file types: extension must match the declared type
const ALLOWED = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  // Random names, so nobody can guess a file's address and uploads can't overwrite each other
  filename: (req, file, cb) =>
    cb(null, crypto.randomBytes(16).toString('hex') + path.extname(file.originalname).toLowerCase()),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 5 }, // 5 MB each, 5 files
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED[ext] && file.mimetype === ALLOWED[ext]) return cb(null, true);
    cb(new Error('Only PDF, PNG and JPG files are allowed'));
  },
});

// Runs the upload and turns any problem into a clean JSON error
const uploadFiles = (req, res, next) =>
  upload.array('files', 5)(req, res, (err) => {
    if (!err) return next();
    const messages = {
      LIMIT_FILE_SIZE: 'Each file must be 5 MB or less',
      LIMIT_FILE_COUNT: 'You can attach at most 5 files',
      LIMIT_UNEXPECTED_FILE: 'You can attach at most 5 files',
    };
    res.status(400).json({ error: messages[err.code] || err.message });
  });

// Deletes files that were saved but not used (for example when validation fails)
const removeFiles = (files = []) =>
  files.forEach((f) => fs.unlink(f.path, () => {}));

module.exports = { uploadFiles, removeFiles, UPLOAD_DIR };