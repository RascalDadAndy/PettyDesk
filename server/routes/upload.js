'use strict';

const express = require('express');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const archiver = require('archiver');

const { pushProgress } = require('../services/progressService');
const { runMatting } = require('../services/mattingService');
const { generateAnimation } = require('../services/animationService');
const { createJob, getJob, updateJob } = require('../models/jobModel');
const storageService = require('../services/storageService');
const uploadValidator = require('../middleware/uploadValidator');

const router = express.Router();

// Multer config
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
    files: 1
  },
  fileFilter: uploadValidator
});

/**
 * POST /api/upload — Upload a photo and start the pet generation pipeline.
 */
router.post('/upload', upload.single('photo'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No photo file provided.' });
    }

    const jobId = uuidv4();
    const originalName = req.file.originalname;
    const mimeType = req.file.mimetype;
    const size = req.file.size;

    // Save uploaded file to disk
    const ext = path.extname(originalName) || '.png';
    const safeFileName = `${jobId}${ext}`;
    const jobDir = jobId;

    storageService.saveFile(path.join(jobDir, safeFileName), req.file.buffer);

    // Create job in Redis
    await createJob(jobId, { originalName, fileName: safeFileName, mimeType, size });
    pushProgress(jobId, 'analyzing', 5, 'Photo uploaded. Analysis started.');

    // Update to analyzing stage
    await updateJob(jobId, { status: 'processing', stage: 'analyzing', progress: 10, message: 'Analyzing photo...' });
    pushProgress(jobId, 'analyzing', 10, 'Analyzing photo dimensions and quality...');

    // Small delay to simulate analysis
    await sleep(300);
    await updateJob(jobId, { stage: 'analyzing', progress: 20, message: 'Photo analysis complete.' });
    pushProgress(jobId, 'analyzing', 20, 'Photo analysis complete. Starting matting...');

    // Start background processing pipeline (non-blocking response)
    const inputPath = storageService.resolveSafe(path.join(jobDir, safeFileName));
    processJobInBackground(jobId, inputPath, jobDir, req.app.locals.io);

    return res.json({
      jobId,
      status: 'processing',
      stage: 'matting',
      progress: 20,
      message: 'Photo analysis complete. Starting matting...'
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Process the job pipeline in the background.
 */
async function processJobInBackground(jobId, inputPath, jobDir, io) {
  try {
    const onProgress = (stage, progress, message) => {
      updateJob(jobId, { stage, progress, message }).catch(() => {});
      pushProgress(jobId, stage, progress, message);
    };

    // Stage 1: Matting
    await updateJob(jobId, { stage: 'matting', progress: 20, message: 'Starting background removal...' });
    const mattedPath = await runMatting(inputPath, jobId, onProgress);

    // Stage 2: Animation generation
    await updateJob(jobId, { stage: 'generating', progress: 72, message: 'Generating animations...' });
    const animationResult = await generateAnimation(mattedPath, jobId, onProgress);

    // Stage 3: Packaging
    onProgress('packaging', 91, 'Creating pet package...');

    const pkgDir = storageService.resolveSafe(path.join(jobDir, 'package'));
    storageService.ensureDir(pkgDir);

    // Copy frames to package directory
    const framesDir = animationResult.framesDir;
    const fs = require('fs');
    const frameFiles = fs.readdirSync(framesDir);
    for (const f of frameFiles) {
      fs.copyFileSync(path.join(framesDir, f), path.join(pkgDir, f));
    }
    // Copy config
    fs.copyFileSync(path.join(storageService.resolveSafe(jobDir), 'pet_config.json'), path.join(pkgDir, 'pet_config.json'));

    onProgress('packaging', 93, 'Creating ZIP archive...');

    // Create ZIP
    const zipPath = storageService.resolveSafe(path.join(jobDir, 'pet_package.zip'));
    await createZip(pkgDir, zipPath);

    onProgress('packaging', 98, 'Package ready.');

    // Update job as done
    const downloadUrl = `/api/download/${jobId}`;
    await updateJob(jobId, {
      status: 'done',
      stage: 'done',
      progress: 100,
      message: 'Pet generation complete!',
      downloadUrl
    });
    pushProgress(jobId, 'done', 100, 'Pet generation complete!');
  } catch (err) {
    console.error(`[Job ${jobId}] Pipeline error:`, err.message);
    await updateJob(jobId, {
      status: 'error',
      stage: 'error',
      progress: 0,
      message: err.message,
      error: err.message
    });
    pushProgress(jobId, 'error', 0, `Error: ${err.message}`);
  }
}

/**
 * Create a ZIP archive of the package directory.
 */
function createZip(sourceDir, outputPath) {
  return new Promise((resolve, reject) => {
    const output = require('fs').createWriteStream(outputPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', resolve);
    archive.on('error', reject);

    archive.pipe(output);
    archive.directory(sourceDir, 'pet');
    archive.finalize();
  });
}

/**
 * GET /api/job/:id — Get job status.
 */
router.get('/job/:id', async (req, res, next) => {
  try {
    const job = await getJob(req.params.id);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/download/:jobId — Download the generated pet package (ZIP).
 */
router.get('/download/:jobId', async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const job = await getJob(jobId);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    if (job.status !== 'done') {
      return res.status(400).json({ error: 'Job not yet completed', status: job.status });
    }

    const zipPath = storageService.resolveSafe(path.join(jobId, 'pet_package.zip'));
    const fs = require('fs');
    if (!fs.existsSync(zipPath)) {
      return res.status(404).json({ error: 'Package file not found' });
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="pet_${jobId}.zip"`);
    fs.createReadStream(zipPath).pipe(res);
  } catch (err) {
    next(err);
  }
});

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = router;
