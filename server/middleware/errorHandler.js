'use strict';

/**
 * Global error handling middleware.
 */
function errorHandler(err, req, res, _next) {
  console.error(`[Error] ${req.method} ${req.path}:`, err.message);

  // Multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({
      error: 'File too large. Maximum size is 10MB.'
    });
  }

  if (err.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      error: 'Too many files. Only one photo can be uploaded at a time.'
    });
  }

  if (err.code === 'INVALID_FILE_FORMAT' || err.code === 'INVALID_FILE_EXTENSION') {
    return res.status(err.status || 400).json({ error: err.message });
  }

  // Path traversal errors
  if (err.message && err.message.includes('Path traversal')) {
    return res.status(403).json({ error: 'Access denied.' });
  }

  // Default error
  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message || 'Internal server error'
  });
}

module.exports = errorHandler;
