'use strict';

const { getRedis } = require('../services/redisService');

/**
 * Job model — all job state stored in Redis under key `job:{id}`.
 * No in-memory Map.
 */
const JOB_PREFIX = 'job:';
const JOB_TTL = 3600; // 1 hour TTL

/**
 * Create a new job in Redis.
 * @param {string} jobId
 * @param {object} data - { originalName, fileName, mimeType, size }
 * @returns {Promise<object>} The created job
 */
async function createJob(jobId, data) {
  const redis = getRedis();
  const job = {
    id: jobId,
    status: 'pending',
    stage: 'analyzing',
    progress: 0,
    message: 'Job created',
    originalName: data.originalName || '',
    fileName: data.fileName || '',
    mimeType: data.mimeType || '',
    size: data.size || 0,
    downloadUrl: null,
    error: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  await redis.set(`${JOB_PREFIX}${jobId}`, JSON.stringify(job), 'EX', JOB_TTL);
  return job;
}

/**
 * Get a job by ID.
 * @param {string} jobId
 * @returns {Promise<object|null>}
 */
async function getJob(jobId) {
  const redis = getRedis();
  const raw = await redis.get(`${JOB_PREFIX}${jobId}`);
  return raw ? JSON.parse(raw) : null;
}

/**
 * Update a job's fields.
 * @param {string} jobId
 * @param {object} updates - Partial job fields to merge
 * @returns {Promise<object>} Updated job
 */
async function updateJob(jobId, updates) {
  const redis = getRedis();
  const key = `${JOB_PREFIX}${jobId}`;
  const raw = await redis.get(key);
  if (!raw) {
    throw new Error(`Job not found: ${jobId}`);
  }

  const job = JSON.parse(raw);
  Object.assign(job, updates, {
    updatedAt: new Date().toISOString()
  });

  await redis.set(key, JSON.stringify(job), 'EX', JOB_TTL);
  return job;
}

/**
 * Delete a job.
 * @param {string} jobId
 */
async function deleteJob(jobId) {
  const redis = getRedis();
  await redis.del(`${JOB_PREFIX}${jobId}`);
}

/**
 * List all jobs (for admin/debugging).
 * @returns {Promise<object[]>}
 */
async function listJobs() {
  const redis = getRedis();
  const keys = await redis.keys(`${JOB_PREFIX}*`);
  if (keys.length === 0) return [];

  const pipeline = redis.pipeline();
  keys.forEach(k => pipeline.get(k));
  const results = await pipeline.exec();

  return results
    .filter(([err]) => !err)
    .map(([_, val]) => {
      try { return JSON.parse(val); } catch (_e) { return null; }
    })
    .filter(Boolean);
}

module.exports = { createJob, getJob, updateJob, deleteJob, listJobs };
