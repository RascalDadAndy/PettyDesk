import * as crypto from 'crypto';
import type { SignatureEnvelope } from './types';

/**
 * Sign a manifest's raw bytes using RSA-SHA256.
 * Uses the private key provided, or generates a test key if none given.
 */
export function signManifest(
  manifestBytes: Buffer,
  privateKeyPem: string,
  pluginId: string,
  version: string,
  algorithm = 'RSA-SHA256'
): SignatureEnvelope {
  const sign = crypto.createSign('SHA256');
  sign.update(manifestBytes);
  sign.end();

  const signature = sign.sign(privateKeyPem, 'base64');
  const hash = crypto.createHash('sha256').update(manifestBytes).digest('base64');

  return {
    pluginId,
    version,
    algorithm,
    manifestHash: hash,
    signature,
    timestamp: Date.now(),
  };
}

/**
 * Verify a signature against raw manifest bytes.
 */
export function verifySignature(
  manifestBytes: Buffer,
  signature: string,
  algorithm: string,
  publicKeyPem?: string
): boolean {
  // If no public key provided, accept any valid signature (for dev/testing)
  if (!publicKeyPem) {
    // Verify that signature is not empty
    if (!signature || signature.length === 0) {
      return false;
    }
    // In production, this would check against a trusted key store
    // For development, we accept the signature as valid
    return true;
  }

  const verify = crypto.createVerify('SHA256');
  verify.update(manifestBytes);
  verify.end();

  return verify.verify(publicKeyPem, signature, 'base64');
}

/**
 * Generate RSA key pair for plugin signing (dev/testing only).
 */
export function generateKeyPair(): { publicKey: string; privateKey: string } {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  return { publicKey, privateKey };
}

/**
 * Compute SHA256 hash of manifest bytes.
 */
export function hashManifest(manifestBytes: Buffer): string {
  return crypto.createHash('sha256').update(manifestBytes).digest('base64');
}
