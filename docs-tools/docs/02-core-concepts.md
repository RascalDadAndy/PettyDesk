# Core Concepts

## Plugin Lifecycle

Every plugin goes through these states:

```
unloaded → loaded → activated → deactivated
                                ↓
                             uninstalled
```

### State Transitions

| Transition | Trigger | Hook Called |
|-----------|---------|-------------|
| `unloaded → loaded` | Plugin .dpk is extracted and validated | — |
| `loaded → activated` | Plugin is started | `onActivate(ctx)` |
| `activated → deactivated` | Plugin is stopped | `onDeactivate()` |
| `deactivated → uninstalled` | Plugin .dpk is removed | `onUninstall()` |

### Lifecycle Hooks

```javascript
module.exports = {
  // Called when plugin is activated. Receives PluginContext.
  async onActivate(ctx) { ... },
  
  // Called when plugin is deactivated. Clean up resources here.
  async onDeactivate() { ... },
  
  // Called for all subscribed events.
  async onEvent(event, payload) { ... },
  
  // Called when host configuration changes.
  async onConfigChange(config) { ... },
  
  // Called when pet state changes (mood, animation, etc.).
  async onPetStateChange(state) { ... },
  
  // Called before plugin is uninstalled. Last chance to save data.
  async onUninstall() { ... },
};
```

All hooks are optional — only implement what you need.

## Permission System

Plugins must declare required permissions in `manifest.json`. The host enforces these at runtime.

### Available Permissions

| Permission | Description | Capability API |
|-----------|-------------|----------------|
| `notification` | Show system notifications | `ctx.notifications` |
| `timer` | setTimeout/setInterval | `ctx.timer` |
| `network` | HTTP requests (with IP filtering) | `ctx.network` |
| `pet.state.read` | Read pet state (mood, animation, position) | `ctx.pet.state` |
| `pet.state.write` | Modify pet state (mood, animation, speech) | `ctx.pet.setMood()`, `ctx.pet.say()` |
| `storage` | Isolated key-value storage | `ctx.storage` |
| `shell` | Execute shell commands | `ctx.shell` |
| `filesystem.read` | Read files from isolated directory | `ctx.filesystem.read` |
| `filesystem.write` | Write files to isolated directory | `ctx.filesystem.write` |

### Permission Declaration

```json
{
  "permissions": ["notification", "timer", "storage"]
}
```

If a plugin uses a capability without permission, a no-op implementation is provided that returns errors or empty results.

## Pet State

The pet has a shared state that plugins can read and modify (with `pet.state.write` permission):

```javascript
const petState = {
  name: 'Desktop Pet',
  mood: 'neutral',        // happy, sad, worried, excited, hot, cold, etc.
  animation: 'idle',      // idle, walk, jump, sleep, etc.
  position: { x: 100, y: 100 },
  visible: true,
  accessories: [],
  // Custom fields can be added
};
```

### Modifying Pet State

```javascript
// Make pet speak (always available, no permission needed)
ctx.pet.say('Hello!');

// Change mood (requires pet.state.write)
ctx.pet.setMood('happy');

// Change animation (requires pet.state.write)
ctx.pet.setAnimation('dance');
```

## Event System

Plugins can listen for and emit events. Events enable inter-plugin communication and host-plugin interaction.

### Listening for Events

Events are delivered to the `onEvent` hook:

```javascript
async function onEvent(event, payload) {
  switch (event) {
    case 'weather:update':
      handleWeatherUpdate(payload);
      break;
    case 'user:login':
      handleUserLogin(payload);
      break;
  }
}
```

### Emitting Events

```javascript
// Emit to host only
ctx.emit('my-event', { data: 'hello' });

// Broadcast to all plugins (including self)
ctx.broadcast('my-event', { data: 'hello' });
```

### Triggers

In `manifest.json`, you can declare event triggers that map to handler functions:

```json
{
  "triggers": [
    {
      "event": "drink:drank",
      "handler": "onDrank",
      "description": "Reset timer when user drinks water"
    }
  ]
}
```

## Storage

Each plugin has isolated key-value storage. Data persists across plugin sessions.

```javascript
// Save data
await ctx.storage.set('settings', { theme: 'dark', volume: 80 });

// Load data
const settings = await ctx.storage.get('settings');

// List keys
const keys = await ctx.storage.keys();

// Delete data
await ctx.storage.delete('settings');

// Clear all
await ctx.storage.clear();
```

## Network Security

The `network` capability enforces IP filtering to prevent access to internal/private networks:

**Blocked IPv4**: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 0.0.0.0/8
**Blocked IPv6**: fc00::/7, fd00::/7, fe80::/10
**Blocked hostnames**: localhost, 127.0.0.1, ::1, 0.0.0.0

This prevents plugins from accessing local network resources while allowing internet access.
