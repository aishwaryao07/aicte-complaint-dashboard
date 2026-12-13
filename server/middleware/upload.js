const multer = require('multer');
const path = require('path');

// Allowed file types: extension must match the declared type
const ALLOWED = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

const upload = multer({
  storage: multer.memoryStorage(),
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

module.exports = { uploadFiles };