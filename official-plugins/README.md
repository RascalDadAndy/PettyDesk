# Official Plugins for Desktop Pet Generator

This directory contains official example plugins demonstrating the Desktop Pet Generator plugin system.

## Plugin List

### [Weather Reminder](./weather-reminder/)
Checks weather every 30 minutes using the free Open-Meteo API and notifies about rain and extreme temperatures. Syncs pet mood with weather conditions.

### [Drink Water Reminder](./drink-water/)
Reminds you to drink water at regular intervals. Configurable, tracks consumption stats, and responds to user interactions.

## Plugin Structure

Each plugin is a directory containing:

```
my-plugin/
├── manifest.json    # Plugin metadata and permissions
├── index.js         # Plugin entry point with lifecycle hooks
└── README.md        # Plugin documentation
```

## Lifecycle Hooks

```javascript
module.exports = {
  onActivate(ctx) { ... },       // Called when plugin is activated
  onDeactivate() { ... },        // Called when plugin is deactivated
  onEvent(event, payload) { ... }, // Called for subscribed events
  onConfigChange(config) { ... },  // Called when config changes
  onPetStateChange(state) { ... }, // Called when pet state changes
};
```

## Building Your Own Plugin

See the [Plugin SDK Documentation](../docs-tools/docs/) for full API reference and guides.
