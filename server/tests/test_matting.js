'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { mockRedisInstance, ensureRedisMocked } = require('./setup');

ensureRedisMocked();

const { runMatting, removeBgAPI, alibabaMattingAPI, localRembgSimulation } = require('../services/mattingService');

describe('Matting Service', () => {
  let testInputPath;
  const testDir = path.join(__dirname, '..', 'uploads', 'test_matting');

  before(() => {
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }
    const pngBuf = createMinimalPNG();
    testInputPath = path.join(testDir, 'input.png');
    fs.writeFileSync(testInputPath, pngBuf);
  });

  beforeEach(() => {
    mockRedisInstance.store.clear();
  });

  after(() => {
    sinon.restore();
    try {
      if (fs.existsSync(testDir)) {
        fs.rmSync(testDir, { recursive: true, force: true });
      }
    } catch (_e) {}
  });

  it('should fall back to local rembg when no API keys configured', async () => {
    const onProgress = sinon.stub();
    const result = await runMatting(testInputPath, 'test-job-1', onProgress);

    expect(result).to.be.a('string');
    expect(result).to.include('matted_local');
    expect(fs.existsSync(result)).to.be.true;
    expect(onProgress.callCount).to.be.at.least(5);
  });

  it('should call onProgress with correct stages during fallback', async () => {
    const calls = [];
    const onProgress = (stage, progress, message) => {
      calls.push({ stage, progress, message });
    };

    await runMatting(testInputPath, 'test-job-2', onProgress);

    const stages = calls.map(c => c.stage);
    expect(stages.every(s => s === 'matting')).to.be.true;

    const messages = calls.map(c => c.message);
    expect(messages.some(m => m.includes('local rembg'))).to.be.true;
  });

  it('should try Remove.bg when API key is available', async () => {
    const pngBuf = createMinimalPNG();
    const axiosStub = sinon.stub(axios, 'post').resolves({
      status: 200,
      data: pngBuf
    });

    const orig = process.env.REMOVE_BG_API_KEY;
    process.env.REMOVE_BG_API_KEY = 'test-key';

    try {
      const result = await removeBgAPI(testInputPath);
      expect(result).to.include('matted_removebg');
      expect(axiosStub.calledOnce).to.be.true;
    } finally {
      process.env.REMOVE_BG_API_KEY = orig;
      axiosStub.restore();
    }
  });

  it('removeBgAPI should call the correct endpoint', async () => {
    const pngBuf = createMinimalPNG();
    const axiosStub = sinon.stub(axios, 'post').resolves({
      status: 200,
      data: pngBuf
    });

    const orig = process.env.REMOVE_BG_API_KEY;
    process.env.REMOVE_BG_API_KEY = 'test-key';

    try {
      await removeBgAPI(testInputPath);
      const callArgs = axiosStub.firstCall.args;
      expect(callArgs[0]).to.equal('https://api.remove.bg/v1.0/removebg');
      expect(callArgs[2].headers).to.have.property('X-Api-Key', 'test-key');
    } finally {
      process.env.REMOVE_BG_API_KEY = orig;
      axiosStub.restore();
    }
  });

  it('alibabaMattingAPI should produce output', async () => {
    const result = await alibabaMattingAPI(testInputPath);
    expect(result).to.include('matted_alibaba');
    expect(fs.existsSync(result)).to.be.true;
  });

  it('localRembgSimulation should produce output', async () => {
    const result = await localRembgSimulation(testInputPath, 'test-job');
    expect(result).to.include('matted_local');
    expect(fs.existsSync(result)).to.be.true;
  });
});

function createMinimalPNG() {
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
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([ihdrType, ihdrData])), 0);
  return Buffer.concat([pngSignature, ihdrLength, ihdrType, ihdrData, crcBuf]);
}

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
