import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { PluginSandbox } from '../src/sandbox';
import { createLogger } from '../src/logger';

describe('Sandbox', () => {
  const manifest = {
    id: 'com.test.sandbox-plugin',
    name: 'Sandbox Test',
    version: '1.0.0',
    description: 'Test plugin for sandbox',
    author: 'Test',
    main: 'index.js',
    permissions: ['timer' as const],
  };

  it('should load plugin code in a sandbox and provide context', async () => {
    const logger = createLogger('com.test.sandbox-plugin');
    const sandbox = new PluginSandbox(
      'com.test.sandbox-plugin',
      ['timer'],
      manifest,
      logger
    );

    const code = `
      module.exports = {
        onActivate: function(ctx) {
          this.activated = true;
          this.ctx = ctx;
        },
        activated: false
      };
    `;

    const module = await sandbox.load(code, 'index.js');
    assert.ok(module.activated === false);

    if (module.onActivate) {
      const ctx = sandbox.getContext();
      module.onActivate(ctx);
      assert.ok(module.activated === true);
    }

    sandbox.dispose();
  });
});
