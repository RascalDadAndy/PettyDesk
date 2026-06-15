# Quick Start: Build Your First Plugin in 5 Minutes

This guide walks you through creating a simple plugin that makes your desktop pet say "Hello, World!"

## Prerequisites

- Node.js 18 or later
- `pet-plugin` CLI installed: `npm install -g @multica/pet-plugin-cli`

## Step 1: Create a Plugin Project

```bash
pet-plugin init hello-world
cd hello-world
```

This creates a plugin with the following structure:

```
hello-world/
├── manifest.json
├── index.js
└── README.md
```

## Step 2: Edit the Manifest

Open `manifest.json` and configure your plugin:

```json
{
  "id": "com.example.hello-world",
  "name": "Hello World",
  "version": "1.0.0",
  "description": "My first Desktop Pet plugin",
  "author": "Your Name",
  "main": "index.js",
  "permissions": ["notification"],
  "minHostVersion": "1.0.0",
  "license": "MIT"
}
```

## Step 3: Write the Plugin Code

Edit `index.js`:

```javascript
let ctx = null;

async function onActivate(pluginCtx) {
  ctx = pluginCtx;
  
  // Make the pet speak!
  ctx.pet.say('Hello, World! 🌍');
  
  // Show a notification
  await ctx.notifications.show(
    'Plugin Activated',
    'Hello World plugin is now running!'
  );
  
  // Set pet mood
  ctx.pet.setMood('happy');
  
  ctx.logger.info('Hello World plugin activated');
}

function onDeactivate() {
  ctx.logger.info('Goodbye!');
}

module.exports = {
  onActivate,
  onDeactivate,
};
```

## Step 4: Package the Plugin

```bash
pet-plugin pack
```

This creates `com.example.hello-world-1.0.0.dpk` — your packaged plugin ready for distribution.

## Step 5: (Optional) Sign the Plugin

Generate a signing key and sign your plugin:

```bash
pet-plugin sign --generate-key
pet-plugin pack --sign
```

## What's Next?

- Learn about the [Core Concepts](./02-core-concepts.md) including permissions, events, and the plugin lifecycle
- Explore the [full API Reference](./03-api-reference.md)
- Check out the [official plugin examples](../../official-plugins/) for more complex usage
- Read the [Publishing Guide](./04-publishing.md) to share your plugin

## Troubleshooting

**"manifest.json not found"**
Make sure you run `pet-plugin pack` from inside your plugin directory.

**"Permission denied" when using network**
Add `"network"` to the permissions array in `manifest.json`.

**Plugin not activating**
Check the host logs. Ensure all required permissions are declared in the manifest.
