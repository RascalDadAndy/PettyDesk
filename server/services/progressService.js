'use strict';

const { progressBus } = require('./eventBus');

/**
 * Push a progress update to both the eventBus (SSE) and emit via Socket.IO
 * if the app instance is available.
 * @param {string} jobId
 * @param {string} stage - One of: analyzing, matting, generating, packaging, done, error
 * @param {number} progress - 0-100
 * @param {string} message - Human-readable message
 */
function pushProgress(jobId, stage, progress, message) {
  const payload = {
    jobId,
    stage,
    progress,
    message,
    timestamp: new Date().toISOString()
  };

  // Emit via event bus (for SSE consumers)
  progressBus.emit('progress', payload);

  // Also emit via job-specific event for SSE route subscription
  progressBus.emit(`job:${jobId}`, payload);

  console.log(`[Progress] job=${jobId} stage=${stage} progress=${progress}% - ${message}`);
}

/**
 * Broadcast progress to a Socket.IO room (called from workers/routes).
 * @param {object} io - Socket.IO server instance
 * @param {string} jobId
 * @param {string} stage
 * @param {number} progress
 * @param {string} message
 */
function broadcastProgress(io, jobId, stage, progress, message) {
  if (io) {
    io.to(`job:${jobId}`).emit('progress', {
      jobId,
      stage,
      progress,
      message,
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = { pushProgress, broadcastProgress };
