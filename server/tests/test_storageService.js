'use strict';

const { expect } = require('chai');
const fs = require('fs');
const path = require('path');
const storageService = require('../services/storageService');

describe('Storage Service', () => {
  const testBaseDir = storageService.getBaseDir();

  before(() => {
    // Ensure base dir exists
    if (!fs.existsSync(testBaseDir)) {
      fs.mkdirSync(testBaseDir, { recursive: true });
    }
  });

  after(() => {
    // Clean up test artifacts
    try {
      const testDir = path.join(testBaseDir, 'test_storage');
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true, force: true });
      }
    } catch (_e) {}
  });

  it('should resolve a safe path within baseDir', () => {
    const result = storageService.resolveSafe('test/photo.png');
    expect(result).to.equal(path.join(testBaseDir, 'test', 'photo.png'));
  });

  it('should resolve root of baseDir', () => {
    const result = storageService.resolveSafe('.');
    expect(result).to.equal(testBaseDir);
  });

  it('should reject path traversal attacks (..)', () => {
    expect(() => storageService.resolveSafe('../../etc/passwd')).to.throw('Path traversal');
  });

  it('should reject path traversal with absolute-ish paths', () => {
    expect(() => storageService.resolveSafe('/etc/passwd')).to.throw('Path traversal');
  });

  it('should save and read files', () => {
    const relPath = 'test_storage/hello.txt';
    storageService.saveFile(relPath, 'Hello World');

    expect(storageService.fileExists(relPath)).to.be.true;

    const content = storageService.readFile(relPath);
    expect(content.toString()).to.equal('Hello World');
  });

  it('should save binary data', () => {
    const relPath = 'test_storage/data.bin';
    const buf = Buffer.from([0x00, 0x01, 0x02, 0x03]);

    storageService.saveFile(relPath, buf);

    const readBack = storageService.readFile(relPath);
    expect(Buffer.compare(buf, readBack)).to.equal(0);
  });

  it('fileExists should return false for non-existent files', () => {
    expect(storageService.fileExists('nonexistent/file.txt')).to.be.false;
  });

  it('fileExists should return false for path traversal attempts', () => {
    expect(storageService.fileExists('../../../etc/passwd')).to.be.false;
  });

  it('should delete files', () => {
    const relPath = 'test_storage/to_delete.txt';
    storageService.saveFile(relPath, 'delete me');
    expect(storageService.fileExists(relPath)).to.be.true;

    storageService.deleteFile(relPath);
    expect(storageService.fileExists(relPath)).to.be.false;
  });

  it('should not throw deleting non-existent files', () => {
    expect(() => storageService.deleteFile('test_storage/does_not_exist.txt')).to.not.throw();
  });

  it('ensureDir should create directories recursively', () => {
    const deepPath = 'test_storage/a/b/c';
    const safePath = storageService.resolveSafe(deepPath);
    storageService.ensureDir(safePath);
    expect(fs.existsSync(safePath)).to.be.true;
  });
});
