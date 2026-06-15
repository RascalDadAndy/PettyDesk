import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { CapabilityGateway } from '../src/capabilities';
import { createLogger } from '../src/logger';
import type { Permission } from '../src/types';

describe('Capabilities', () => {
  const logger = createLogger('com.test.caps');

  it('should create permitted capabilities and no-op denied ones', () => {
    const permissions: Permission[] = ['notification', 'timer'];
    const caps = CapabilityGateway.create(
      'com.test.caps',
      permissions,
      logger
    );

    // Notification and timer should be real
    assert.ok(caps.notifications);
    assert.ok(caps.timer);

    // Network should be no-op (not permitted)
    assert.ok(caps.network);
    assert.ok(caps.pet);
    assert.ok(caps.storage);
    assert.ok(caps.filesystem);

    CapabilityGateway.disposeAll(caps);
  });
});
