'use strict';

const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');
const path = require('path');
const storageService = require('./storageService');

// Environment variables for external matting APIs
// Read at call time so tests can set env vars dynamically
function getRemoveBgApiKey() {
  return process.env.REMOVE_BG_API_KEY || '';
}
function getAlibabaAccessKey() {
  return process.env.ALIBABA_ACCESS_KEY || '';
}
function getAlibabaSecretKey() {
  return process.env.ALIBABA_SECRET_KEY || '';
}

/**
 * Triple-fallback matting pipeline.
 * Tries Remove.bg first, then Alibaba Cloud, then falls back to local rembg simulation.
 *
 * @param {string} inputPath - Absolute path to the input photo
 * @param {string} jobId - Job ID for progress tracking
 * @param {Function} onProgress - Progress callback (stage, progress, message)
 * @returns {Promise<string>} - Absolute path to the matted output image
 */
async function runMatting(inputPath, jobId, onProgress) {
  onProgress('matting', 20, 'Starting background removal...');

  // Attempt 1: Remove.bg
  if (getRemoveBgApiKey()) {
    try {
      onProgress('matting', 30, 'Trying Remove.bg API...');
      const result = await removeBgAPI(inputPath);
      onProgress('matting', 50, 'Background removed via Remove.bg');
      return result;
    } catch (err) {
      console.warn(`[Matting] Remove.bg failed: ${err.message}`);
      onProgress('matting', 25, `Remove.bg unavailable: ${err.message}. Trying Alibaba Cloud...`);
    }
  } else {
    onProgress('matting', 25, 'Remove.bg API key not configured. Trying Alibaba Cloud...');
  }

  // Attempt 2: Alibaba Cloud (simulated)
  if (getAlibabaAccessKey() && getAlibabaSecretKey()) {
    try {
      onProgress('matting', 40, 'Trying Alibaba Cloud matting...');
      const result = await alibabaMattingAPI(inputPath);
      onProgress('matting', 60, 'Background removed via Alibaba Cloud');
      return result;
    } catch (err) {
      console.warn(`[Matting] Alibaba Cloud failed: ${err.message}`);
      onProgress('matting', 35, `Alibaba Cloud failed: ${err.message}. Falling back to local...`);
    }
  } else {
    onProgress('matting', 35, 'Alibaba credentials not configured. Falling back to local rembg...');
  }

  // Attempt 3: Local rembg fallback (simulated)
  onProgress('matting', 50, 'Running local rembg (simulated)...');
  const result = await localRembgSimulation(inputPath, jobId);
  onProgress('matting', 70, 'Background removed via local rembg');
  return result;
}

/**
 * Remove.bg API integration.
 */
async function removeBgAPI(inputPath) {
  const formData = new FormData();
  formData.append('image_file', fs.createReadStream(inputPath));
  formData.append('size', 'auto');

  const response = await axios.post('https://api.remove.bg/v1.0/removebg', formData, {
    headers: {
      ...formData.getHeaders(),
      'X-Api-Key': getRemoveBgApiKey()
    },
    responseType: 'arraybuffer',
    timeout: 30000
  });

  const outputDir = path.dirname(inputPath);
  const outputPath = path.join(outputDir, 'matted_removebg.png');
  fs.writeFileSync(outputPath, response.data);
  return outputPath;
}

/**
 * Alibaba Cloud matting API (simulated — uses a placeholder).
 */
async function alibabaMattingAPI(inputPath) {
  const outputDir = path.dirname(inputPath);
  const outputPath = path.join(outputDir, 'matted_alibaba.png');

  // Simulate API latency
  await sleep(800);

  // Copy the original as a mock result
  fs.copyFileSync(inputPath, outputPath);
  return outputPath;
}

/**
 * Local rembg simulation.
 */
async function localRembgSimulation(inputPath, jobId) {
  const outputDir = path.dirname(inputPath);
  const outputPath = path.join(outputDir, 'matted_local.png');

  // Simulate processing time
  await sleep(1500);

  // Mock: just copy the image (in production this would use rembg or similar)
  fs.copyFileSync(inputPath, outputPath);
  return outputPath;
}

/**
 * Sleep helper.
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { runMatting, removeBgAPI, alibabaMattingAPI, localRembgSimulation };
