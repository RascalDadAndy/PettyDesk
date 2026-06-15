# API Reference

Complete reference for the `PluginContext` object passed to `onActivate(ctx)`.

## PluginContext

### Properties

| Property | Type | Permission Required | Description |
|----------|------|-------------------|-------------|
| `ctx.manifest` | `PluginManifest` | — | Read-only plugin manifest |
| `ctx.logger` | `PluginLogger` | — | Scoped logger instance |
| `ctx.notifications` | `NotificationAPI` | `notification` | System notification API |
| `ctx.timer` | `TimerAPI` | `timer` | Timer/setInterval API |
| `ctx.network` | `NetworkAPI` | `network` | HTTP network API |
| `ctx.pet` | `PetAPI` | varies | Pet state and interaction |
| `ctx.storage` | `StorageAPI` | `storage` | Isolated key-value storage |
| `ctx.shell` | `ShellAPI` | `shell` | Shell command execution |
| `ctx.filesystem` | `FilesystemAPI` | varies | Isolated filesystem access |

### Methods

#### `ctx.emit(event, payload?)`

Emit an event to the host.

```javascript
ctx.emit('data:updated', { count: 42 });
```

#### `ctx.broadcast(event, payload?)`

Broadcast an event to all plugins (including self).

```javascript
ctx.broadcast('sync:request', { type: 'full' });
```

---

## PluginLogger

```javascript
ctx.logger.debug('Debug message', { extra: 'data' });
ctx.logger.info('Info message');
ctx.logger.warn('Warning!');
ctx.logger.error('Error occurred', error);
```

Log format: `[timestamp] [pluginId] message`

---

## NotificationAPI

### `show(title, body, options?): Promise<string>`

Show an immediate notification.

```javascript
const id = await ctx.notifications.show(
  'Title',
  'Notification body',
  { urgency: 'critical' }
);
```

### `schedule(title, body, delayMs, options?): Promise<string>`

Schedule a notification for later.

```javascript
const id = await ctx.notifications.schedule(
  'Reminder',
  'Time to check in!',
  300000, // 5 minutes
  { urgency: 'normal' }
);
```

### `cancel(id)`

Cancel a scheduled notification.

```javascript
ctx.notifications.cancel(id);
```

### NotificationOptions

| Option | Type | Values | Default |
|--------|------|--------|---------|
| `urgency` | `string` | `'low'`, `'normal'`, `'critical'` | `'normal'` |
| `icon` | `string` | Icon path | — |
| `actions` | `NotificationAction[]` | `[{ id, label }]` | — |

---

## TimerAPI

### `setTimeout(callback, delayMs): number`

```javascript
const id = ctx.timer.setTimeout(() => {
  ctx.logger.info('Fired after 5 seconds');
}, 5000);
```

### `setInterval(callback, intervalMs): number`

```javascript
const id = ctx.timer.setInterval(() => {
  ctx.logger.info('Fires every 60 seconds');
}, 60000);
```

### `clearTimeout(id)`

```javascript
ctx.timer.clearTimeout(id);
```

### `clearInterval(id)`

```javascript
ctx.timer.clearInterval(id);
```

**Important**: All timers are automatically cleaned up on plugin deactivation.

---

## NetworkAPI

### `fetch(url, options?): Promise<NetworkResponse>`

```javascript
const response = await ctx.network.fetch('https://api.example.com/data', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ key: 'value' }),
  timeout: 10000,
});

if (response.ok) {
  const data = await response.json();
}
```

### `get(url, headers?): Promise<NetworkResponse>`

```javascript
const response = await ctx.network.get('https://api.example.com/data');
const text = await response.text();
```

### `post(url, body, headers?): Promise<NetworkResponse>`

```javascript
const response = await ctx.network.post(
  'https://api.example.com/submit',
  { key: 'value' }
);
```

### NetworkResponse

| Property/Method | Type | Description |
|----------------|------|-------------|
| `ok` | `boolean` | Status 200-299 |
| `status` | `number` | HTTP status code |
| `statusText` | `string` | Status message |
| `headers` | `Record<string, string>` | Response headers |
| `text()` | `Promise<string>` | Response body as text |
| `json<T>()` | `Promise<T>` | Response body as JSON |

---

## PetAPI

### Properties

```javascript
ctx.pet.state.name        // string
ctx.pet.state.mood        // string: 'happy', 'sad', 'neutral', 'worried', etc.
ctx.pet.state.animation   // string: 'idle', 'walk', 'jump', 'sleep', etc.
ctx.pet.state.position    // { x: number, y: number }
ctx.pet.state.visible     // boolean
ctx.pet.state.accessories // string[]
```

### `say(message)`

Makes the pet display a speech bubble.

```javascript
ctx.pet.say('Hello, world!');
```

### `setMood(mood)`

Changes the pet's mood (requires `pet.state.write`).

```javascript
ctx.pet.setMood('happy');
ctx.pet.setMood('sad');
ctx.pet.setMood('excited');
ctx.pet.setMood('worried');
ctx.pet.setMood('hot');
ctx.pet.setMood('cold');
```

### `setAnimation(animation)`

Changes the pet's animation (requires `pet.state.write`).

```javascript
ctx.pet.setAnimation('idle');
ctx.pet.setAnimation('walk');
ctx.pet.setAnimation('jump');
ctx.pet.setAnimation('sleep');
ctx.pet.setAnimation('dance');
```

### `on(event, handler)`

Listen for pet events.

```javascript
ctx.pet.on('click', () => {
  ctx.pet.say('You clicked me!');
});
```

### `off(event, handler)`

Remove a pet event listener.

---

## StorageAPI

### `get<T>(key): Promise<T | null>`

```javascript
const count = await ctx.storage.get('visitCount');
// count is the stored value or null
```

### `set<T>(key, value): Promise<void>`

```javascript
await ctx.storage.set('visitCount', 42);
await ctx.storage.set('config', { theme: 'dark', volume: 80 });
```

### `delete(key): Promise<void>`

```javascript
await ctx.storage.delete('visitCount');
```

### `keys(): Promise<string[]>`

```javascript
const allKeys = await ctx.storage.keys();
// ['visitCount', 'config', 'lastRun']
```

### `clear(): Promise<void>`

```javascript
await ctx.storage.clear();
```

---

## ShellAPI

### `exec(command, options?): Promise<ShellResult>`

```javascript
const result = await ctx.shell.exec('echo hello', { timeout: 5000 });
console.log(result.stdout); // 'hello\n'
console.log(result.exitCode); // 0
```

Note: Requires `shell` permission. Output is limited to 1MB by default.

---

## FilesystemAPI

### Read API (`ctx.filesystem.read`)

```javascript
// Requires filesystem.read permission
const content = await ctx.filesystem.read.readFile('data.txt');
const buffer = await ctx.filesystem.read.readFileBuffer('image.png');
const files = await ctx.filesystem.read.readDir('/');
const stat = await ctx.filesystem.read.stat('data.txt');
const exists = await ctx.filesystem.read.exists('config.json');
```

### Write API (`ctx.filesystem.write`)

```javascript
// Requires filesystem.write permission
await ctx.filesystem.write.writeFile('output.txt', 'Hello!');
await ctx.filesystem.write.mkdir('subdir');
await ctx.filesystem.write.copy('src.txt', 'dest.txt');
await ctx.filesystem.write.move('old.txt', 'new.txt');
await ctx.filesystem.write.remove('temp.txt');
```

**Security**: All paths are resolved relative to the plugin's isolated directory. Path traversal (`../`) is blocked.
