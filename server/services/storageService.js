'use strict';

const path = require('path');
const fs = require('fs');

// Base directory for all file storage operations
const BASE_DIR = path.resolve(__dirname, '..', 'uploads');

/**
 * Resolve and validate a path to ensure it stays within the base directory.
 * Prevents path traversal attacks.
 * @param {string} userPath - User-supplied path component
 * @returns {string} Resolved, safe absolute path
 * @throws {Error} If the resolved path escapes BASE_DIR
 */
function resolveSafe(userPath) {
  // Normalize and resolve the full path
  const resolved = path.resolve(BASE_DIR, userPath);

  // Ensure it stays within BASE_DIR
  if (!resolved.startsWith(BASE_DIR + path.sep) && resolved !== BASE_DIR) {
    throw new Error(`Path traversal detected: "${userPath}" resolves outside base directory`);
  }

  return resolved;
}

/**
 * Ensure a directory exists (create it recursively if needed).
 * @param {string} dirPath - Absolute path to the directory
 */
function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

/**
 * Get the base uploads directory.
 * @returns {string}
 */
function getBaseDir() {
  return BASE_DIR;
}

/**
 * Save a buffer to a safe path within the uploads directory.
 * @param {string} relativePath - Relative path within uploads
 * @param {Buffer|string} data - File content
 */
function saveFile(relativePath, data) {
  const safePath = resolveSafe(relativePath);
  ensureDir(path.dirname(safePath));
  fs.writeFileSync(safePath, data);
  return safePath;
}

/**
 * Read a file from a safe path within the uploads directory.
 * @param {string} relativePath
 * @returns {Buffer}
 */
function readFile(relativePath) {
  const safePath = resolveSafe(relativePath);
  return fs.readFileSync(safePath);
}

/**
 * Check if a file exists at the given relative path.
 * @param {string} relativePath
 * @returns {boolean}
 */
function fileExists(relativePath) {
  try {
    const safePath = resolveSafe(relativePath);
    return fs.existsSync(safePath);
  } catch (_e) {
    return false;
  }
}

/**
 * Delete a file or directory recursively.
 * @param {string} relativePath
 */
function deleteFile(relativePath) {
  const safePath = resolveSafe(relativePath);
  if (fs.existsSync(safePath)) {
    fs.rmSync(safePath, { recursive: true, force: true });
  }
}

module.exports = {
  BASE_DIR,
  resolveSafe,
  ensureDir,
  getBaseDir,
  saveFile,
  readFile,
  fileExists,
  deleteFile
};
