'use strict';

const { expect } = require('chai');
const sinon = require('sinon');
const { mockRedisInstance, ensureRedisMocked } = require('./setup');

ensureRedisMocked();

const { createJob, getJob, updateJob, deleteJob, listJobs } = require('../models/jobModel');

describe('Job Model (Redis-backed)', () => {
  beforeEach(() => {
    mockRedisInstance.store.clear();
  });

  after(() => {
    sinon.restore();
  });

  it('should create a job and store in Redis', async () => {
    const data = { originalName: 'photo.png', fileName: 'abc123.png', mimeType: 'image/png', size: 1024 };
    const job = await createJob('job-1', data);

    expect(job).to.have.property('id', 'job-1');
    expect(job).to.have.property('status', 'pending');
    expect(job).to.have.property('stage', 'analyzing');
    expect(job).to.have.property('progress', 0);
    expect(job).to.have.property('originalName', 'photo.png');
    expect(job).to.have.property('createdAt');

    const raw = mockRedisInstance.store.get('job:job-1');
    expect(raw).to.be.a('string');
    const parsed = JSON.parse(raw);
    expect(parsed.id).to.equal('job-1');
  });

  it('should retrieve a job by ID', async () => {
    await createJob('job-2', { originalName: 'test.jpg', fileName: 'def456.jpg', mimeType: 'image/jpeg', size: 2048 });

    const job = await getJob('job-2');
    expect(job).to.not.be.null;
    expect(job.id).to.equal('job-2');
    expect(job.originalName).to.equal('test.jpg');
  });

  it('should return null for non-existent job', async () => {
    const job = await getJob('nonexistent');
    expect(job).to.be.null;
  });

  it('should update job fields', async () => {
    await createJob('job-4', { originalName: 'test.webp', fileName: 'ghi789.webp', mimeType: 'image/webp', size: 4096 });

    const updated = await updateJob('job-4', {
      status: 'processing',
      stage: 'generating',
      progress: 50,
      message: 'Halfway there'
    });

    expect(updated.status).to.equal('processing');
    expect(updated.stage).to.equal('generating');
    expect(updated.progress).to.equal(50);
    expect(updated.message).to.equal('Halfway there');

    const retrieved = await getJob('job-4');
    expect(retrieved.status).to.equal('processing');
    expect(retrieved.progress).to.equal(50);
  });

  it('should update updatedAt on each update', async () => {
    await createJob('job-5', { originalName: 'x.png', fileName: 'x.png', mimeType: 'image/png', size: 100 });

    const original = await getJob('job-5');
    const originalUpdatedAt = original.updatedAt;

    await sleep(50);

    const updated = await updateJob('job-5', { progress: 30 });
    expect(updated.updatedAt).to.not.equal(originalUpdatedAt);
  });

  it('should throw when updating non-existent job', async () => {
    try {
      await updateJob('nope', { progress: 50 });
      expect.fail('Should have thrown');
    } catch (err) {
      expect(err.message).to.include('not found');
    }
  });

  it('should delete a job', async () => {
    await createJob('job-6', { originalName: 'del.png', fileName: 'del.png', mimeType: 'image/png', size: 1 });

    await deleteJob('job-6');
    const job = await getJob('job-6');
    expect(job).to.be.null;
  });

  it('should list all jobs', async () => {
    await createJob('job-a', { originalName: 'a.png', fileName: 'a.png', mimeType: 'image/png', size: 1 });
    await createJob('job-b', { originalName: 'b.png', fileName: 'b.png', mimeType: 'image/png', size: 2 });
    await createJob('job-c', { originalName: 'c.png', fileName: 'c.png', mimeType: 'image/png', size: 3 });

    const jobs = await listJobs();
    expect(jobs).to.be.an('array');
    expect(jobs.length).to.equal(3);

    const ids = jobs.map(j => j.id).sort();
    expect(ids).to.deep.equal(['job-a', 'job-b', 'job-c']);
  });

  it('should return empty array when no jobs exist', async () => {
    const jobs = await listJobs();
    expect(jobs).to.deep.equal([]);
  });

  it('should store downloadUrl when set', async () => {
    await createJob('job-dl', { originalName: 'dl.png', fileName: 'dl.png', mimeType: 'image/png', size: 1 });
    await updateJob('job-dl', {
      status: 'done',
      stage: 'done',
      progress: 100,
      downloadUrl: '/api/download/job-dl'
    });

    const job = await getJob('job-dl');
    expect(job.downloadUrl).to.equal('/api/download/job-dl');
  });
});

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
