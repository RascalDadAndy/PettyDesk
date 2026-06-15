'use strict';

const EventEmitter = require('events');

// Standalone EventEmitter for progress events
const progressBus = new EventEmitter();
progressBus.setMaxListeners(50);

module.exports = { progressBus };
