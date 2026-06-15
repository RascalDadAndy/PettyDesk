# pet-plugin CLI

Command-line tool for creating, packaging, and signing Desktop Pet Generator plugins.

## Installation

```bash
npm install -g @multica/pet-plugin-cli
```

## Commands

### `pet-plugin init <name>`

Generate a new plugin project from the basic template.

```bash
pet-plugin init my-awesome-plugin
# Creates: ./my-awesome-plugin/
#   ├── manifest.json
#   ├── index.js
#   └── README.md
```

Options:
- `-d, --dir <directory>` - Target directory (default: current directory)

The plugin name is automatically sanitized:
- Spaces and special characters become hyphens
- Existing reverse-domain prefixes are stripped
- Plugin ID format: `com.example.<sanitized-name>`

### `pet-plugin pack`

Package a plugin directory into a `.dpk` file (ZIP archive).

```bash
pet-plugin pack
# Creates: com.example.my-plugin-1.0.0.dpk
```

Options:
- `-d, --dir <directory>` - Plugin directory (default: current directory)
- `-o, --output <path>` - Output .dpk file path
- `--sign` - Also sign the package after packing

The pack command automatically includes:
- `manifest.json`
- Main entry file (from manifest `main` field)
- `signature.json` (if present)
- `README.md` (if present)

### `pet-plugin sign`

Sign a plugin manifest using RSA-SHA256.

```bash
pet-plugin sign
# Uses keys/private.pem if available
```

Options:
- `-d, --dir <directory>` - Plugin directory (default: current directory)
- `-k, --key <path>` - Path to private key PEM file
- `--generate-key` - Generate a new RSA key pair (creates keys/private.pem and keys/public.pem)

The sign command:
1. Reads `manifest.json` as raw bytes
2. Signs with RSA-SHA256 using the private key
3. Writes `signature.json` containing the signature envelope

### `pet-plugin pack --sign`

Combined pack + sign in one command.

```bash
pet-plugin pack --sign
```

## Key Management

Generate keys for signing:

```bash
pet-plugin sign --generate-key
```

This creates:
- `keys/private.pem` - Keep this secret! (permissions set to 600)
- `keys/public.pem` - Share this for verification

## Example Workflow

```bash
# Create a new plugin
pet-plugin init weather-alerts
cd weather-alerts

# Edit manifest.json and index.js...

# Generate signing key
pet-plugin sign --generate-key

# Package and sign
pet-plugin pack --sign
```
