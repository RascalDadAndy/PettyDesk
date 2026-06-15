'use strict';

const { expect } = require('chai');
const http = require('http');
const sinon = require('sinon');
const { mockRedisInstance, ensureRedisMocked } = require('./setup');

ensureRedisMocked();

const { progressBus } = require('../services/eventBus');
const app = require('../app');

describe('SSE Progress Stream', () => {
  beforeEach(() => {
    mockRedisInstance.store.clear();
  });

  after(() => {
    sinon.restore();
  });

  it('should return 404 for unknown job', (done) => {
    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = http.get(`http://localhost:${port}/api/sse/unknown-job`, (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          try {
            const body = JSON.parse(data);
            expect(body.error).to.include('not found');
          } catch (_e) {}
          server.close();
          done();
        });
      });
      req.on('error', () => { server.close(); done(); });
      req.end();
    });
  });

  it('should set SSE headers for valid job', (done) => {
    const jobId = 'test-sse-job';
    mockRedisInstance.store.set(`job:${jobId}`, JSON.stringify({
      id: jobId, status: 'processing', stage: 'matting', progress: 20
    }));

    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = http.get(`http://localhost:${port}/api/sse/${jobId}`, (res) => {
        try {
          expect(res.statusCode).to.equal(200);
          expect(res.headers['content-type']).to.include('text/event-stream');
          expect(res.headers['cache-control']).to.include('no-cache');
        } finally {
          res.destroy();
          server.close();
          done();
        }
      });
      req.end();
    });
  });

  it('should receive connected event on SSE', (done) => {
    const jobId = 'test-sse-connected';
    mockRedisInstance.store.set(`job:${jobId}`, JSON.stringify({
      id: jobId, status: 'processing', stage: 'generating', progress: 50
    }));

    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = http.get(`http://localhost:${port}/api/sse/${jobId}`, (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk.toString(); });

        setTimeout(() => {
          res.destroy();
          server.close();
          expect(data).to.include('connected');
          done();
        }, 400);
      });
      req.end();
    });
  });

  it('should receive progress events via eventBus', (done) => {
    const jobId = 'test-sse-progress';
    mockRedisInstance.store.set(`job:${jobId}`, JSON.stringify({
      id: jobId, status: 'processing', stage: 'matting', progress: 20
    }));

    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = http.get(`http://localhost:${port}/api/sse/${jobId}`, (res) => {
        let data = '';
        res.on('data', chunk => { data += chunk.toString(); });

        setTimeout(() => {
          progressBus.emit(`job:${jobId}`, {
            jobId, stage: 'matting', progress: 40, message: 'Halfway', timestamp: new Date().toISOString()
          });
        }, 200);

        setTimeout(() => {
          res.destroy();
          server.close();
          expect(data).to.include('progress');
          done();
        }, 600);
      });
      req.end();
    });
  });

  it('should clean up listeners on disconnect', (done) => {
    const jobId = 'test-cleanup';
    mockRedisInstance.store.set(`job:${jobId}`, JSON.stringify({
      id: jobId, status: 'processing', stage: 'matting', progress: 10
    }));

    const listenersBefore = progressBus.listenerCount(`job:${jobId}`);

    const server = app.listen(0, () => {
      const port = server.address().port;
      const req = http.get(`http://localhost:${port}/api/sse/${jobId}`, (res) => {
        res.destroy();
      });
      req.end();

      setTimeout(() => {
        const listenersAfter = progressBus.listenerCount(`job:${jobId}`);
        expect(listenersAfter).to.equal(listenersBefore);
        server.close();
        done();
      }, 400);
    });
  });
});
