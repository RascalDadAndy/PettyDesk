'use strict';

const Redis = require('ioredis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';

let redisClient = null;

/**
 * Get or create the Redis client (singleton).
 */
function getRedis() {
  if (!redisClient) {
    redisClient = new Redis(REDIS_URL, {
      maxRetriesPerRequest: 3,
      retryStrategy(times) {
        if (times > 5) return null; // stop retrying
        return Math.min(times * 200, 2000);
      },
      lazyConnect: true
    });

    redisClient.on('error', (err) => {
      console.error('[Redis] Connection error:', err.message);
    });

    redisClient.on('connect', () => {
      console.log('[Redis] Connected successfully.');
    });
  }
  return redisClient;
}

/**
 * Close the Redis connection gracefully.
 */
async function closeRedis() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch (_e) {
      // force disconnect if quit fails
      redisClient.disconnect();
    }
    redisClient = null;
    console.log('[Redis] Connection closed.');
  }
}

module.exports = { getRedis, closeRedis };
