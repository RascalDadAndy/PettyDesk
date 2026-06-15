'use strict';

const { expect } = require('chai');
const { progressBus } = require('../services/eventBus');

describe('EventBus', () => {
  afterEach(() => {
    progressBus.removeAllListeners();
  });

  it('should emit and receive progress events', (done) => {
    const testPayload = {
      jobId: '123',
      stage: 'matting',
      progress: 50,
      message: 'Processing',
      timestamp: new Date().toISOString()
    };

    progressBus.on('progress', (payload) => {
      expect(payload).to.deep.include({
        jobId: '123',
        stage: 'matting',
        progress: 50
      });
      expect(payload).to.have.property('timestamp');
      done();
    });

    progressBus.emit('progress', testPayload);
  });

  it('should support job-specific events', (done) => {
    progressBus.on('job:abc', (payload) => {
      expect(payload.jobId).to.equal('abc');
      expect(payload.stage).to.equal('generating');
      done();
    });

    progressBus.emit('job:abc', {
      jobId: 'abc',
      stage: 'generating',
      progress: 80,
      message: 'Almost done'
    });
  });

  it('should allow multiple listeners on the same event', () => {
    let count1 = 0, count2 = 0;

    progressBus.on('multi', () => { count1++; });
    progressBus.on('multi', () => { count2++; });

    progressBus.emit('multi');

    expect(count1).to.equal(1);
    expect(count2).to.equal(1);
  });

  it('should allow removing listeners', () => {
    let count = 0;
    const handler = () => { count++; };

    progressBus.on('removable', handler);
    progressBus.emit('removable');
    expect(count).to.equal(1);

    progressBus.removeListener('removable', handler);
    progressBus.emit('removable');
    expect(count).to.equal(1); // should not increment
  });

  it('should set max listeners correctly', () => {
    expect(progressBus.getMaxListeners()).to.equal(50);
  });
});
