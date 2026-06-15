'use strict';

const fs = require('fs');
const path = require('path');

/**
 * AI Animation generation service.
 * Generates pet animation frames (idle, sleep, alert).
 * In production, this would call an AI animation API.
 * For development, generates simple placeholder frames.
 *
 * @param {string} mattedImagePath - Path to the background-removed image
 * @param {string} jobId - Job ID for progress tracking
 * @param {Function} onProgress - Progress callback (stage, progress, message)
 * @returns {Promise<object>} - Object with paths to generated frames
 */
async function generateAnimation(mattedImagePath, jobId, onProgress) {
  const outputDir = path.dirname(mattedImagePath);
  const framesDir = path.join(outputDir, 'frames');

  // Create frames directory
  if (!fs.existsSync(framesDir)) {
    fs.mkdirSync(framesDir, { recursive: true });
  }

  onProgress('generating', 72, 'Generating idle animation frames...');

  // Generate idle frames (4 frames)
  const idleFrames = [];
  for (let i = 0; i < 4; i++) {
    await sleep(200);
    const framePath = path.join(framesDir, `idle_${i}.png`);
    // Mock: copy matted image as placeholder frame
    fs.copyFileSync(mattedImagePath, framePath);
    idleFrames.push(framePath);
    onProgress('generating', 72 + Math.floor((i + 1) / 4 * 8), `Idle frame ${i + 1}/4`);
  }

  onProgress('generating', 80, 'Generating sleep animation frames...');

  // Generate sleep frames (3 frames)
  const sleepFrames = [];
  for (let i = 0; i < 3; i++) {
    await sleep(200);
    const framePath = path.join(framesDir, `sleep_${i}.png`);
    fs.copyFileSync(mattedImagePath, framePath);
    sleepFrames.push(framePath);
    onProgress('generating', 80 + Math.floor((i + 1) / 3 * 6), `Sleep frame ${i + 1}/3`);
  }

  onProgress('generating', 86, 'Generating alert animation frames...');

  // Generate alert frames (2 frames)
  const alertFrames = [];
  for (let i = 0; i < 2; i++) {
    await sleep(200);
    const framePath = path.join(framesDir, `alert_${i}.png`);
    fs.copyFileSync(mattedImagePath, framePath);
    alertFrames.push(framePath);
    onProgress('generating', 86 + Math.floor((i + 1) / 2 * 4), `Alert frame ${i + 1}/2`);
  }

  onProgress('generating', 90, 'Animation frames generated');

  // Generate a config file for the pet
  const config = {
    jobId,
    animations: {
      idle: idleFrames.map(f => path.basename(f)),
      sleep: sleepFrames.map(f => path.basename(f)),
      alert: alertFrames.map(f => path.basename(f))
    },
    frameRate: 8,
    generatedAt: new Date().toISOString()
  };
  fs.writeFileSync(path.join(outputDir, 'pet_config.json'), JSON.stringify(config, null, 2));

  return {
    outputDir,
    framesDir,
    config,
    idleFrames,
    sleepFrames,
    alertFrames
  };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { generateAnimation };
