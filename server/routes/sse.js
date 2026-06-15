'use strict';

const express = require('express');
const { progressBus } = require('../services/eventBus');
const { getJob } = require('../models/jobModel');

const router = express.Router();

/**
 * GET /api/sse/:jobId — SSE progress stream for a specific job.
 * Subscribes to progressBus events for the given jobId.
 */
router.get('/sse/:jobId', async (req, res) => {
  const { jobId } = req.params;

  // Verify job exists
  const job = await getJob(jobId);
  if (!job) {
    res.status(404).json({ error: 'Job not found' });
    return;
  }

  // Set SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // Disable nginx buffering

  // Send initial connection event
  res.write(`data: ${JSON.stringify({ type: 'connected', jobId })}\n\n`);

  // Send current job state
  res.write(`data: ${JSON.stringify({ type: 'state', job })}\n\n`);

  // Listen for progress events on the job-specific channel
  const onProgress = (payload) => {
    if (res.writableEnded) return;
    try {
      res.write(`data: ${JSON.stringify({ type: 'progress', ...payload })}\n\n`);
    } catch (_e) {
      // Client may have disconnected
    }
  };

  // Listen on both the global channel and job-specific channel
  const onGlobalProgress = (payload) => {
    if (payload.jobId === jobId && !res.writableEnded) {
      try {
        res.write(`data: ${JSON.stringify({ type: 'progress', ...payload })}\n\n`);
      } catch (_e) {}
    }
  };

  progressBus.on(`job:${jobId}`, onProgress);
  progressBus.on('progress', onGlobalProgress);

  // Keep-alive heartbeat every 15 seconds
  const heartbeat = setInterval(() => {
    if (res.writableEnded) return;
    try {
      res.write(`: heartbeat\n\n`);
    } catch (_e) {}
  }, 15000);

  // Cleanup on client disconnect
  req.on('close', () => {
    clearInterval(heartbeat);
    progressBus.removeListener(`job:${jobId}`, onProgress);
    progressBus.removeListener('progress', onGlobalProgress);
  });
});

module.exports = router;
