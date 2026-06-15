'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const request = require('supertest');
const fs = require('fs');
const path = require('path');
const { mockRedisInstance, ensureRedisMocked } = require('./setup');

// Ensure Redis is mocked before requiring app
ensureRedisMocked();

beforeEach(() => {
  mockRedisInstance.store.clear();
});

const app = require('../app');

describe('Upload API', () => {
  const testImagePath = path.join(__dirname, 'fixtures');
  let testImageBuffer;

  before(() => {
    if (!fs.existsSync(testImagePath)) {
      fs.mkdirSync(testImagePath, { recursive: true });
    }

    const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
    const ihdrData = Buffer.alloc(13);
    ihdrData.writeUInt32BE(1, 0);
    ihdrData.writeUInt32BE(1, 4);
    ihdrData[8] = 8;
    ihdrData[9] = 2;
    ihdrData[10] = 0;
    ihdrData[11] = 0;
    ihdrData[12] = 0;
    const ihdrType = Buffer.from('IHDR');
    const ihdrLength = Buffer.alloc(4);
    ihdrLength.writeUInt32BE(13, 0);
    const crcData = Buffer.concat([ihdrType, ihdrData]);
    const crc = crc32(crcData);
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc, 0);
    testImageBuffer = Buffer.concat([pngSignature, ihdrLength, ihdrType, ihdrData, crcBuf]);
    fs.writeFileSync(path.join(testImagePath, 'test.png'), testImageBuffer);
  });

  after(() => {
    sinon.restore();
    try {
      if (fs.existsSync(testImagePath)) {
        fs.rmSync(testImagePath, { recursive: true, force: true });
      }
    } catch (_e) {}
  });

  it('should reject requests without a file', async () => {
    const res = await request(app).post('/api/upload');
    expect(res.status).to.equal(400);
    expect(res.body.error).to.include('No photo file');
  });

  it('should accept a valid PNG upload', async () => {
    const res = await request(app)
      .post('/api/upload')
      .attach('photo', testImageBuffer, 'test.png');

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('jobId');
    expect(res.body.status).to.equal('processing');
  });

  it('should accept a valid JPEG upload', async () => {
    const jpegBuffer = Buffer.from([
      0xFF, 0xD8, 0xFF, 0xE0, 0x00, 0x10, 0x4A, 0x46,
      0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01,
      0x00, 0x01, 0x00, 0x00, 0xFF, 0xDB, 0x00, 0x43,
      0x00, 0xFF, 0xD9
    ]);

    const res = await request(app)
      .post('/api/upload')
      .attach('photo', jpegBuffer, 'test.jpg');

    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('jobId');
  });

  it('should reject files larger than 10MB', async () => {
    const bigBuffer = Buffer.alloc(11 * 1024 * 1024);
    const res = await request(app)
      .post('/api/upload')
      .attach('photo', bigBuffer, 'large.png');

    expect(res.status).to.equal(413);
    expect(res.body.error).to.include('too large');
  });

  it('should reject unsupported file formats', async () => {
    const textBuffer = Buffer.from('not an image');
    const res = await request(app)
      .post('/api/upload')
      .attach('photo', textBuffer, 'test.txt');

    expect(res.status).to.equal(400);
  });

  it('should return job status for a valid job ID', async () => {
    const uploadRes = await request(app)
      .post('/api/upload')
      .attach('photo', testImageBuffer, 'test.png');

    const jobId = uploadRes.body.jobId;
    const res = await request(app).get(`/api/job/${jobId}`);
    expect(res.status).to.equal(200);
    expect(res.body).to.have.property('id', jobId);
  });

  it('should return 404 for unknown job ID', async () => {
    const res = await request(app).get('/api/job/nonexistent-id');
    expect(res.status).to.equal(404);
  });

  it('should return 400 when downloading incomplete job', async () => {
    const uploadRes = await request(app)
      .post('/api/upload')
      .attach('photo', testImageBuffer, 'test.png');

    const jobId = uploadRes.body.jobId;
    const res = await request(app).get(`/api/download/${jobId}`);
    expect(res.status).to.equal(400);
  });
});

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xEDB88320 : 0);
    }
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
