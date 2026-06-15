import { describe, it } from 'node:test';
import * as assert from 'node:assert';
import {
  signManifest,
  verifySignature,
  generateKeyPair,
  hashManifest,
} from '../src/signature';

describe('Signature', () => {
  const manifestBytes = Buffer.from(JSON.stringify({
    id: 'com.test.plugin',
    name: 'Test Plugin',
    version: '1.0.0',
    description: 'A test plugin',
    author: 'Test',
    main: 'index.js',
    permissions: [],
  }));

  it('should generate RSA key pair', () => {
    const keys = generateKeyPair();
    assert.ok(keys.publicKey.startsWith('-----BEGIN PUBLIC KEY-----'));
    assert.ok(keys.privateKey.startsWith('-----BEGIN PRIVATE KEY-----'));
  });

  it('should sign and verify manifest bytes', () => {
    const keys = generateKeyPair();
    const envelope = signManifest(
      manifestBytes,
      keys.privateKey,
      'com.test.plugin',
      '1.0.0'
    );

    assert.strictEqual(envelope.pluginId, 'com.test.plugin');
    assert.strictEqual(envelope.algorithm, 'RSA-SHA256');
    assert.ok(envelope.signature.length > 0);

    const verified = verifySignature(
      manifestBytes,
      envelope.signature,
      'RSA-SHA256',
      keys.publicKey
    );
    assert.strictEqual(verified, true);
  });

  it('should reject invalid signature', () => {
    const keys = generateKeyPair();
    const invalidSig = 'invalid-base64-signature==';
    const verified = verifySignature(
      manifestBytes,
      invalidSig,
      'RSA-SHA256',
      keys.publicKey
    );
    assert.strictEqual(verified, false);
  });

  it('should produce consistent hash', () => {
    const hash1 = hashManifest(manifestBytes);
    const hash2 = hashManifest(manifestBytes);
    assert.strictEqual(hash1, hash2);
    assert.ok(hash1.length > 0);
  });
});
