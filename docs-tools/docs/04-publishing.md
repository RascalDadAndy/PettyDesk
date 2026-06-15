# Publishing Plugins

This guide covers packaging, signing, and distributing your Desktop Pet Generator plugins.

## Prerequisites

Install the CLI tool:

```bash
npm install -g @multica/pet-plugin-cli
```

## Packaging

### Basic Package

Navigate to your plugin directory and run:

```bash
pet-plugin pack
```

This creates a `.dpk` file (ZIP archive) containing:
- `manifest.json`
- Main entry file (specified in manifest `main` field)
- `signature.json` (if present)
- `README.md` (if present)

The output filename follows the pattern: `<plugin-id>-<version>.dpk`

### Package with Custom Output

```bash
pet-plugin pack --output ./dist/my-plugin-v2.dpk
```

## Signing

Signing proves the authenticity and integrity of your plugin. The host can verify the signature before loading.

### Generate a Key Pair

```bash
pet-plugin sign --generate-key
```

This creates:
- `keys/private.pem` — **Keep this secret!** (permissions: 600)
- `keys/public.pem` — Share this for verification

### Sign Your Plugin

```bash
pet-plugin sign
```

This uses the key in `keys/private.pem` by default. To use a different key:

```bash
pet-plugin sign --key /path/to/private.pem
```

### What Gets Signed

The `sign` command:

1. Reads `manifest.json` as raw bytes (exact JSON representation)
2. Computes SHA-256 hash of the manifest bytes
3. Signs the hash with RSA-SHA256 using your private key
4. Writes `signature.json`:

```json
{
  "pluginId": "com.example.my-plugin",
  "version": "1.0.0",
  "algorithm": "RSA-SHA256",
  "manifestHash": "base64-encoded-sha256-hash",
  "signature": "base64-encoded-rsa-signature",
  "timestamp": 1718400000000
}
```

### Combined Pack + Sign

```bash
pet-plugin pack --sign
```

This packages the plugin and signs it in one command.

## Verification

The host verifies plugins on load:

1. Extracts `manifest.json` and `signature.json`
2. Recomputes SHA-256 hash of manifest bytes
3. Verifies RSA-SHA256 signature against the public key
4. Rejects plugin if verification fails

## Distribution

### Distribution Methods

| Method | Description |
|--------|-------------|
| **Plugin Registry** | Submit to the official plugin registry (coming soon) |
| **Direct Download** | Share the `.dpk` file directly |
| **GitHub Releases** | Publish `.dpk` files as release assets |
| **Plugin Marketplace** | Submit to the in-app marketplace (coming soon) |

### Recommended Package Structure

```
my-plugin/
├── manifest.json      # Required: plugin metadata
├── index.js           # Required: plugin entry point
├── signature.json     # Recommended: signed manifest
├── keys/
│   ├── private.pem    # DO NOT INCLUDE in distribution
│   └── public.pem     # Include for verification
├── README.md          # Plugin documentation
├── CHANGELOG.md       # Version history
└── assets/            # Optional: plugin assets
    └── icon.png
```

### Example GitHub Workflow

```yaml
name: Package and Release Plugin
on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm install -g @multica/pet-plugin-cli
      - run: pet-plugin pack --sign
      - uses: softprops/action-gh-release@v1
        with:
          files: '*.dpk'
```

## Versioning

Follow semantic versioning (SemVer):

- **MAJOR** (1.0.0 → 2.0.0): Breaking changes to plugin behavior or API
- **MINOR** (1.0.0 → 1.1.0): New features, backward compatible
- **PATCH** (1.0.0 → 1.0.1): Bug fixes, backward compatible

The host can enforce version compatibility using `minHostVersion` and `maxHostVersion` in the manifest.

## Troubleshooting

**"Error: No private key found"**
Run `pet-plugin sign --generate-key` to create a key pair first.

**"Signature verification failed"**
Ensure you're using the correct key pair. The public key must match the private key used for signing.

**"manifest.json not found"**
Run `pet-plugin pack` from inside your plugin directory.
