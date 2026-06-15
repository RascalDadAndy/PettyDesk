import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import { validateManifest, isValidManifest } from '../src/manifest';

describe('Manifest Validation', () => {
  const validManifest = {
    id: 'com.example.test-plugin',
    name: 'Test Plugin',
    version: '1.0.0',
    description: 'A test plugin for unit testing',
    author: 'Test Author',
    main: 'index.js',
    permissions: ['notification', 'timer'],
  };

  it('should validate a correct manifest', () => {
    const result = validateManifest(validManifest);
    assert.strictEqual(result.id, 'com.example.test-plugin');
    assert.strictEqual(result.name, 'Test Plugin');
    assert.strictEqual(result.version, '1.0.0');
  });

  it('should reject invalid plugin id format', () => {
    assert.throws(() => {
      validateManifest({ ...validManifest, id: 'bad-id' });
    }, /Manifest validation failed/);
  });

  it('should reject invalid semver', () => {
    assert.throws(() => {
      validateManifest({ ...validManifest, version: 'not-semver' });
    }, /version/);
  });

  it('should reject invalid permissions', () => {
    assert.throws(() => {
      validateManifest({
        ...validManifest,
        permissions: ['invalid-permission'],
      });
    }, /permissions/);
  });

  it('isValidManifest returns true for valid manifests', () => {
    assert.strictEqual(isValidManifest(validManifest), true);
  });

  it('isValidManifest returns false for invalid manifests', () => {
    assert.strictEqual(isValidManifest({}), false);
  });

  it('should accept optional fields', () => {
    const withOptionals = {
      ...validManifest,
      minHostVersion: '1.0.0',
      icon: 'icon.png',
      homepage: 'https://example.com',
      triggers: [{ event: 'test', handler: 'onTest' }],
    };
    const result = validateManifest(withOptionals);
    assert.strictEqual(result.icon, 'icon.png');
    assert.strictEqual(result.homepage, 'https://example.com');
    assert.strictEqual(result.triggers?.length, 1);
  });
});
