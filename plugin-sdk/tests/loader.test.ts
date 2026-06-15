import { describe, it, before, after } from 'node:test';
import * as assert from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import AdmZip from 'adm-zip';
import { PluginLoader } from '../src/loader';

describe('Loader', () => {
  const testDir = path.join(os.tmpdir(), `dpk-test-${Date.now()}`);
  const dpkPath = path.join(testDir, 'test-plugin.dpk');

  before(() => {
    fs.mkdirSync(testDir, { recursive: true });

    // Create a mock .dpk (zip) file
    const zip = new AdmZip();
    zip.addFile('manifest.json', Buffer.from(JSON.stringify({
      id: 'com.test.loader-plugin',
      name: 'Loader Test',
      version: '1.0.0',
      description: 'Test plugin for loader',
      author: 'Test',
      main: 'index.js',
      permissions: ['notification'],
    })));
    zip.addFile('index.js', Buffer.from('module.exports = { onActivate: function() {} };'));
    zip.writeZip(dpkPath);
  });

  after(() => {
    if (fs.existsSync(testDir)) {
      fs.rmSync(testDir, { recursive: true, force: true });
    }
  });

  it('should load a .dpk file and extract manifest + code', async () => {
    const result = await PluginLoader.load(dpkPath, false);
    assert.strictEqual(result.manifest.id, 'com.test.loader-plugin');
    assert.strictEqual(result.manifest.name, 'Loader Test');
    assert.ok(result.code.includes('onActivate'));
    assert.strictEqual(result.verified, true);
  });

  it('should read manifest from a .dpk file', async () => {
    const manifest = await PluginLoader.readManifest(dpkPath);
    assert.strictEqual(manifest.id, 'com.test.loader-plugin');
    assert.strictEqual(manifest.permissions[0], 'notification');
  });
});
