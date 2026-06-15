'use strict';

const Bull = require('bull');
const { getRedis } = require('../services/redisService');
const { pushProgress } = require('../services/progressService');
const { runMatting } = require('../services/mattingService');
const { generateAnimation } = require('../services/animationService');
const { updateJob } = require('../models/jobModel');
const storageService = require('../services/storageService');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

// Animation queue — uses Bull backed by Redis
const animationQueue = new Bull('animation-processing', REDIS_URL);

/**
 * Process an animation job.
 * Job data: { jobId, inputPath, jobDir }
 */
animationQueue.process(async (job) => {
  const { jobId, inputPath, jobDir } = job.data;

  console.log(`[Worker] Starting job ${jobId}`);

  const onProgress = (stage, progress, message) => {
    updateJob(jobId, { stage, progress, message }).catch(() => {});
    pushProgress(jobId, stage, progress, message);
    job.progress(progress);
  };

  try {
    // Stage 1: Matting
    await updateJob(jobId, { status: 'processing', stage: 'matting', progress: 20, message: 'Starting matting...' });
    pushProgress(jobId, 'matting', 20, 'Starting matting...');
    const mattedPath = await runMatting(inputPath, jobId, onProgress);

    // Stage 2: Animation
    await updateJob(jobId, { stage: 'generating', progress: 72, message: 'Generating animations...' });
    pushProgress(jobId, 'generating', 72, 'Generating animations...');
    const animationResult = await generateAnimation(mattedPath, jobId, onProgress);

    // Stage 3: Packaging
    onProgress('packaging', 91, 'Creating pet package...');

    const pkgDir = storageService.resolveSafe(`${jobDir}/package`);
    storageService.ensureDir(pkgDir);

    // Copy frames
    const fs = require('fs');
    const path = require('path');
    const frameFiles = fs.readdirSync(animationResult.framesDir);
    for (const f of frameFiles) {
      fs.copyFileSync(path.join(animationResult.framesDir, f), path.join(pkgDir, f));
    }
    // Copy config
    fs.copyFileSync(
      storageService.resolveSafe(`${jobDir}/pet_config.json`),
      path.join(pkgDir, 'pet_config.json')
    );

    onProgress('packaging', 93, 'Creating ZIP archive...');

    // Create ZIP
    const archiver = require('archiver');
    const zipPath = storageService.resolveSafe(`${jobDir}/pet_package.zip`);
    await new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipPath);
      const archive = archiver('zip', { zlib: { level: 9 } });
      output.on('close', resolve);
      archive.on('error', reject);
      archive.pipe(output);
      archive.directory(pkgDir, 'pet');
      archive.finalize();
    });

    onProgress('packaging', 98, 'Package ready.');

    const downloadUrl = `/api/download/${jobId}`;
    await updateJob(jobId, {
      status: 'done',
      stage: 'done',
      progress: 100,
      message: 'Pet generation complete!',
      downloadUrl
    });
    pushProgress(jobId, 'done', 100, 'Pet generation complete!');

    console.log(`[Worker] Job ${jobId} completed successfully`);
    return { success: true, downloadUrl };
  } catch (err) {
    console.error(`[Worker] Job ${jobId} failed:`, err.message);
    await updateJob(jobId, {
      status: 'error',
      stage: 'error',
      progress: 0,
      message: err.message,
      error: err.message
    });
    pushProgress(jobId, 'error', 0, `Error: ${err.message}`);
    throw err;
  }
});

// Queue event handlers
animationQueue.on('completed', (job) => {
  console.log(`[Queue] Job ${job.id} completed`);
});

animationQueue.on('failed', (job, err) => {
  console.error(`[Queue] Job ${job.id} failed:`, err.message);
});

/**
 * Add a job to the animation queue.
 * @param {object} data - { jobId, inputPath, jobDir }
 * @returns {Promise<object>} Bull job
 */
async function enqueueAnimationJob(data) {
  return animationQueue.add(data, {
    attempts: 3,
    backoff: { type: 'exponential', delay: 5000 },
    removeOnComplete: true,
    removeOnFail: false
  });
}

module.exports = { animationQueue, enqueueAnimationJob };
