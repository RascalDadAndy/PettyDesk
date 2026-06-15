const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

/**
 * Sign a plugin's manifest.json using RSA-SHA256.
 * Generates signature.json in the plugin directory.
 */
async function sign(pluginDir, keyPath, generateKey) {
  const dir = path.resolve(pluginDir);

  // Read manifest
  const manifestPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    console.error('Error: manifest.json not found in plugin directory');
    process.exit(1);
  }

  const manifestRaw = fs.readFileSync(manifestPath, 'utf-8');
  let manifest;
  try {
    manifest = JSON.parse(manifestRaw);
  } catch (e) {
    console.error('Error: Invalid manifest.json -', e.message);
    process.exit(1);
  }

  const manifestBytes = Buffer.from(JSON.stringify(manifest));

  // Handle key generation
  if (generateKey) {
    console.log('🔑 Generating RSA key pair...');
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });

    const keysDir = path.join(dir, 'keys');
    fs.mkdirSync(keysDir, { recursive: true });

    const privKeyPath = path.join(keysDir, 'private.pem');
    const pubKeyPath = path.join(keysDir, 'public.pem');

    fs.writeFileSync(privKeyPath, privateKey);
    fs.writeFileSync(pubKeyPath, publicKey);

    // Restrict private key permissions
    try {
      fs.chmodSync(privKeyPath, 0o600);
    } catch (e) {
      // chmod may not work on all platforms
    }

    console.log(`   Private key: ${privKeyPath}`);
    console.log(`   Public key:  ${pubKeyPath}`);
    keyPath = privKeyPath;
  }

  // Get private key
  let privateKey;
  if (keyPath) {
    try {
      privateKey = fs.readFileSync(path.resolve(keyPath), 'utf-8');
    } catch (e) {
      console.error(`Error: Cannot read private key from ${keyPath}`);
      process.exit(1);
    }
  } else {
    // Look for keys/private.pem in plugin directory
    const defaultKeyPath = path.join(dir, 'keys', 'private.pem');
    if (fs.existsSync(defaultKeyPath)) {
      privateKey = fs.readFileSync(defaultKeyPath, 'utf-8');
      console.log('📄 Using existing key from keys/private.pem');
    } else {
      console.error('Error: No private key found. Use --generate-key to create one, or --key to specify.');
      process.exit(1);
    }
  }

  // Sign
  const sign = crypto.createSign('SHA256');
  sign.update(manifestBytes);
  sign.end();

  const signature = sign.sign(privateKey, 'base64');
  const hash = crypto.createHash('sha256').update(manifestBytes).digest('base64');

  const envelope = {
    pluginId: manifest.id,
    version: manifest.version,
    algorithm: 'RSA-SHA256',
    manifestHash: hash,
    signature,
    timestamp: Date.now(),
  };

  const signaturePath = path.join(dir, 'signature.json');
  fs.writeFileSync(signaturePath, JSON.stringify(envelope, null, 2));

  console.log(`✅ Plugin signed: ${manifest.id} v${manifest.version}`);
  console.log(`   Signature written to: signature.json`);
  console.log(`   Algorithm: RSA-SHA256`);
}

module.exports = sign;
