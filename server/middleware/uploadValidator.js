'use strict';

/**
 * Multer file filter for upload validation.
 * Validates format (JPEG, PNG, WebP) and provides format checking.
 */
const ALLOWED_MIMETYPES = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

function uploadValidator(req, file, cb) {
  // Check MIME type
  if (!ALLOWED_MIMETYPES.includes(file.mimetype)) {
    const err = new Error(`Unsupported file format: ${file.mimetype}. Allowed: JPEG, PNG, WebP.`);
    err.code = 'INVALID_FILE_FORMAT';
    err.status = 400;
    return cb(err, false);
  }

  // Check file extension
  const ext = '.' + file.originalname.split('.').pop().toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    const err = new Error(`Unsupported file extension: ${ext}. Allowed: .jpg, .jpeg, .png, .webp`);
    err.code = 'INVALID_FILE_EXTENSION';
    err.status = 400;
    return cb(err, false);
  }

  cb(null, true);
}

module.exports = uploadValidator;
