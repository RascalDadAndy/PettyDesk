'use strict';

/**
 * Test setup: mocks for axios (remove.bg) and Redis.
 * This runs before all tests.
 */

const sinon = require('sinon');
const EventEmitter = require('events');

// Mock Redis class
class MockRedis extends EventEmitter {
  constructor() {
    super();
    this.store = new Map();
    this.pipelineCalls = [];
  }

  async get(key) {
    return this.store.get(key) || null;
  }

  async set(key, value) {
    this.store.set(key, value);
    return 'OK';
  }

  async del(key) {
    this.store.delete(key);
    return 1;
  }

  async keys(pattern) {
    const regexStr = '^' + pattern.replace(/\*/g, '.*') + '$';
    const regex = new RegExp(regexStr);
    return Array.from(this.store.keys()).filter(k => regex.test(k));
  }

  pipeline() {
    const self = this;
    const commands = [];
    const pipeline = {
      get(key) { commands.push({ cmd: 'get', key }); return pipeline; },
      set(key, val) { commands.push({ cmd: 'set', key, val }); return pipeline; },
      del(key) { commands.push({ cmd: 'del', key }); return pipeline; },
      async exec() {
        const results = [];
        for (const c of commands) {
          try {
            if (c.cmd === 'get') {
              const val = await self.get(c.key);
              results.push([null, val]);
            } else if (c.cmd === 'set') {
              await self.set(c.key, c.val);
              results.push([null, 'OK']);
            } else if (c.cmd === 'del') {
              await self.del(c.key);
              results.push([null, 1]);
            }
          } catch (err) {
            results.push([err, null]);
          }
        }
        return results;
      }
    };
    return pipeline;
  }

  async quit() {
    this.store.clear();
    return 'OK';
  }

  disconnect() {
    this.store.clear();
  }
}

// Create a persistent mock Redis instance
const mockRedisInstance = new MockRedis();

// Mock redisService globally (once)
let _redisStubbed = false;
function ensureRedisMocked() {
  if (_redisStubbed) return;
  _redisStubbed = true;

  const redisService = require('../services/redisService');
  sinon.stub(redisService, 'getRedis').callsFake(() => mockRedisInstance);
  sinon.stub(redisService, 'closeRedis').resolves();
}

// Clean up after all tests
after(() => {
  sinon.restore();
});

module.exports = { MockRedis, mockRedisInstance, ensureRedisMocked };
