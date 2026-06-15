'use strict';

const http = require('http');
const { Server: SocketIOServer } = require('socket.io');
const app = require('./app');
const { closeRedis } = require('./services/redisService');
const { progressBus } = require('./services/eventBus');

const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

// Socket.IO setup
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST']
  }
});

// Expose io to routes/services via app.locals
app.locals.io = io;

// Progress event forwarding via Socket.IO rooms
progressBus.on('progress', ({ jobId, stage, progress, message, timestamp }) => {
  io.to(`job:${jobId}`).emit('progress', { jobId, stage, progress, message, timestamp });
});

io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);

  socket.on('subscribe', (jobId) => {
    socket.join(`job:${jobId}`);
    console.log(`[Socket.IO] ${socket.id} subscribed to job:${jobId}`);
  });

  socket.on('unsubscribe', (jobId) => {
    socket.leave(`job:${jobId}`);
    console.log(`[Socket.IO] ${socket.id} unsubscribed from job:${jobId}`);
  });

  socket.on('disconnect', () => {
    console.log(`[Socket.IO] Client disconnected: ${socket.id}`);
  });
});

// Graceful shutdown
async function shutdown(signal) {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  try {
    await closeRedis();
    console.log('[Server] Redis connection closed.');
  } catch (err) {
    console.error('[Server] Error closing Redis:', err.message);
  }
  server.close(() => {
    console.log('[Server] HTTP server closed.');
    process.exit(0);
  });
  // Force exit after 10 seconds
  setTimeout(() => {
    console.error('[Server] Forced shutdown after timeout.');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`[Server] Desktop Pet Generator running on port ${PORT}`);
    console.log(`[Server] CORS origin: ${process.env.CORS_ORIGIN || '*'}`);
    console.log(`[Server] Redis URL: ${process.env.REDIS_URL || 'redis://localhost:6379'}`);
  });
}

module.exports = server;
