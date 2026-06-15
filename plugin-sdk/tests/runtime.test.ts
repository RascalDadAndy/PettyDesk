import { describe, it, beforeEach, afterEach } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import AdmZip from 'adm-zip';
import { PluginRuntime } from '../src/runtime';

describe('Runtime', () => {
  let testDir: string;
  let dpkPath: string;
  let runtime: PluginRuntime;

  beforeEach(() => {
    testDir = path.join(os.tmpdir(), `runtime-test-${Date.now()}`);
    fs.mkdirSync(testDir, { recursive: true });

    // Create a mock .dpk file
    const zip = new AdmZip();
    zip.addFile('manifest.json', Buffer.from(JSON.stringify({
      id: 'com.test.runtime-plugin',
      name: 'Runtime Test Plugin',
      version: '1.0.0',
      description: 'A test plugin for runtime testing',
      author: 'Test',
      main: 'index.js',
      permissions: ['notification', 'timer'],
    })));
    zip.addFile('index.js', Buffer.from(`
      module.exports = {
        onActivate: function(ctx) {
          ctx.logger.info('Plugin activated!');
        },
        onDeactivate: function() {
          // cleanup
        },
        activated: false
      };
    `));
    dpkPath = path.join(testDir, 'test-plugin.dpk');
    zip.writeZip(dpkPath);

    runtime = new PluginRuntime();
  });

  afterEach(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should load a plugin from .dpk file', async () => {
    const result = await runtime.load(dpkPath, false);
    assert.strictEqual(result.manifest.id, 'com.test.runtime-plugin');
    assert.strictEqual(runtime.getState(), 'loaded');
  });

  it('should activate a loaded plugin', async () => {
    await runtime.load(dpkPath, false);
    await runtime.activate();
    assert.strictEqual(runtime.getState(), 'activated');
    const status = runtime.getStatus();
    assert.ok(status.activatedAt);
    assert.strictEqual(status.name, 'Runtime Test Plugin');
  });

  it('should deactivate an activated plugin', async () => {
    await runtime.load(dpkPath, false);
    await runtime.activate();
    await runtime.deactivate();
    assert.strictEqual(runtime.getState(), 'deactivated');
  });
});
