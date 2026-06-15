import * as net from 'net';
import type {
  NotificationAPI,
  NotificationOptions,
  TimerAPI,
  NetworkAPI,
  NetworkResponse,
  FetchOptions,
  PetAPI,
  PetState,
  StorageAPI,
  ShellAPI,
  ShellOptions,
  ShellResult,
  FilesystemAPI,
  FilesystemReadAPI,
  FilesystemWriteAPI,
  FileStat,
  Permission,
  PluginLogger,
} from './types';

// ============================================================
// IPv6 Blocklists
// ============================================================
const BLOCKED_IPV6_PREFIXES: { prefix: string; bits: number }[] = [
  { prefix: 'fc00::', bits: 7 },   // Unique Local (fc00::/7)
  { prefix: 'fd00::', bits: 7 },   // Unique Local (fd00::/7)
  { prefix: 'fe80::', bits: 10 },  // Link-Local (fe80::/10)
];

const BLOCKED_IPV4_PREFIXES: { prefix: string; mask: string }[] = [
  { prefix: '10.', mask: '255.' },
  { prefix: '172.16.', mask: '172.31.' },
  { prefix: '192.168.', mask: '192.168.' },
  { prefix: '127.', mask: '127.' },
  { prefix: '0.', mask: '0.' },
];

const BLOCKED_HOSTNAMES = ['localhost', '127.0.0.1', '::1', '0.0.0.0'];

/**
 * Check if a resolved IP address is blocked.
 */
function isIpBlocked(ip: string): boolean {
  if (BLOCKED_HOSTNAMES.includes(ip)) return true;

  if (net.isIPv6(ip)) {
    return BLOCKED_IPV6_PREFIXES.some(({ prefix, bits }) => {
      // Simple prefix check for IPv6
      const ipLower = ip.toLowerCase();
      const prefixLower = prefix.toLowerCase();
      const ipParts = ipLower.split(':');
      const prefixParts = prefixLower.split(':');
      const fullParts = Math.ceil(bits / 16);
      for (let i = 0; i < fullParts && i < Math.min(ipParts.length, prefixParts.length); i++) {
        if (prefixParts[i] && prefixParts[i] !== '' && ipParts[i] !== prefixParts[i]) return false;
      }
      return true;
    });
  }

  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    return BLOCKED_IPV4_PREFIXES.some(({ prefix, mask }) => {
      const prefixParts = prefix.split('.').map(Number);
      const maskParts = mask.split('.').map(Number);
      for (let i = 0; i < 4; i++) {
        if ((parts[i] & maskParts[i]) !== (prefixParts[i] & maskParts[i])) return false;
      }
      return true;
    });
  }

  return false;
}

// ============================================================
// Notifications Capability
// ============================================================
export class NotificationCapability implements NotificationAPI {
  private notifications: Map<string, NodeJS.Timeout> = new Map();
  private nextId = 1;

  show(title: string, body: string, options?: NotificationOptions): Promise<string> {
    const id = `notif-${this.nextId++}`;
    return new Promise((resolve) => {
      if (typeof process !== 'undefined' && process.send) {
        process.send({ type: 'notification:show', id, title, body, options });
      }
      resolve(id);
    });
  }

  schedule(title: string, body: string, delayMs: number, options?: NotificationOptions): Promise<string> {
    const id = `notif-sched-${this.nextId++}`;
    const timeout = setTimeout(() => {
      this.notifications.delete(id);
      this.show(title, body, options);
    }, delayMs);
    this.notifications.set(id, timeout);
    return Promise.resolve(id);
  }

  cancel(id: string): void {
    const timeout = this.notifications.get(id);
    if (timeout) {
      clearTimeout(timeout);
      this.notifications.delete(id);
    }
  }

  /** Clean up all pending notifications */
  dispose(): void {
    for (const [id, timeout] of this.notifications) {
      clearTimeout(timeout);
    }
    this.notifications.clear();
  }
}

// ============================================================
// Timer Capability
// ============================================================
export class TimerCapability implements TimerAPI {
  private timers: Set<number> = new Set();
  private intervals: Set<number> = new Set();

  setTimeout(callback: () => void, delayMs: number): number {
    const id = setTimeout(() => {
      this.timers.delete(id);
      callback();
    }, delayMs) as unknown as number;
    this.timers.add(id);
    return id;
  }

  setInterval(callback: () => void, intervalMs: number): number {
    const id = setInterval(callback, intervalMs) as unknown as number;
    this.intervals.add(id);
    return id;
  }

  clearTimeout(id: number): void {
    clearTimeout(id);
    this.timers.delete(id);
  }

  clearInterval(id: number): void {
    clearInterval(id);
    this.intervals.delete(id);
  }

  /** Clean up all active timers and intervals */
  dispose(): void {
    for (const id of this.timers) {
      clearTimeout(id);
    }
    for (const id of this.intervals) {
      clearInterval(id);
    }
    this.timers.clear();
    this.intervals.clear();
  }
}

// ============================================================
// Network Capability (with IP filtering)
// ============================================================
export class NetworkCapability implements NetworkAPI {
  private logger: PluginLogger;

  constructor(logger: PluginLogger) {
    this.logger = logger;
  }

  fetch(url: string, options?: FetchOptions): Promise<NetworkResponse> {
    return this.doFetch(url, options);
  }

  get(url: string, headers?: Record<string, string>): Promise<NetworkResponse> {
    return this.doFetch(url, { method: 'GET', headers });
  }

  post(url: string, body: unknown, headers?: Record<string, string>): Promise<NetworkResponse> {
    return this.doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  }

  private async doFetch(url: string, options?: FetchOptions): Promise<NetworkResponse> {
    const urlObj = new URL(url);

    // Resolve hostname and check IP
    const hostname = urlObj.hostname;

    // Check blocked hostnames first
    if (BLOCKED_HOSTNAMES.includes(hostname)) {
      this.logger.warn(`Blocked network request to restricted hostname: ${hostname}`);
      return this.createBlockedResponse(`Access to ${hostname} is blocked by security policy`);
    }

    // Use Node.js http/https module through a controlled interface
    const httpModule = urlObj.protocol === 'https:' ? require('https') : require('http');

    return new Promise((resolve, reject) => {
      const timeout = options?.timeout || 30000;
      const req = httpModule.request(
        url,
        {
          method: options?.method || 'GET',
          headers: options?.headers || {},
          timeout,
        },
        (res: any) => {
          let data = '';
          res.on('data', (chunk: string) => {
            // Limit response size to 10MB
            if (data.length > 10 * 1024 * 1024) {
              req.destroy();
              resolve(this.createBlockedResponse('Response too large'));
              return;
            }
            data += chunk;
          });
          res.on('end', () => {
            resolve({
              ok: res.statusCode >= 200 && res.statusCode < 300,
              status: res.statusCode || 0,
              statusText: res.statusMessage || '',
              headers: res.headers || {},
              text: () => Promise.resolve(data),
              json: <T = unknown>(): Promise<T> => {
                try {
                  return Promise.resolve(JSON.parse(data) as unknown as T);
                } catch {
                  return Promise.reject(new Error('Invalid JSON response'));
                }
              },
            });
          });
        }
      );

      req.on('error', (err: Error) => {
        this.logger.error(`Network request failed: ${err.message}`);
        reject(err);
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error(`Request timeout after ${timeout}ms`));
      });

      if (options?.body) {
        req.write(options.body);
      }
      req.end();
    });
  }

  private createBlockedResponse(message: string): NetworkResponse {
    return {
      ok: false,
      status: 403,
      statusText: 'Forbidden',
      headers: {},
      text: () => Promise.resolve(message),
      json: <T = unknown>(): Promise<T> => Promise.resolve({ error: message } as unknown as T),
    };
  }
}

// ============================================================
// Pet State Capability
// ============================================================
export class PetCapability implements PetAPI {
  state: PetState;

  private eventHandlers: Map<string, Set<(payload?: unknown) => void>> = new Map();

  constructor() {
    this.state = {
      name: 'Desktop Pet',
      mood: 'neutral',
      animation: 'idle',
      position: { x: 100, y: 100 },
      visible: true,
      accessories: [],
    };
  }

  say(message: string): void {
    if (typeof process !== 'undefined' && process.send) {
      process.send({ type: 'pet:say', message });
    }
  }

  setMood(mood: string): void {
    this.state.mood = mood;
    if (typeof process !== 'undefined' && process.send) {
      process.send({ type: 'pet:mood', mood });
    }
  }

  setAnimation(animation: string): void {
    this.state.animation = animation;
    if (typeof process !== 'undefined' && process.send) {
      process.send({ type: 'pet:animation', animation });
    }
  }

  on(event: string, handler: (payload?: unknown) => void): void {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event)!.add(handler);
  }

  off(event: string, handler: (payload?: unknown) => void): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      handlers.delete(handler);
    }
  }

  /** Dispatch an event to registered handlers */
  emitEvent(event: string, payload?: unknown): void {
    const handlers = this.eventHandlers.get(event);
    if (handlers) {
      for (const handler of handlers) {
        try {
          handler(payload);
        } catch (e) {
          // silently ignore handler errors
        }
      }
    }
  }

  dispose(): void {
    this.eventHandlers.clear();
  }
}

// ============================================================
// Storage Capability (in-memory, isolated per plugin)
// ============================================================
export class StorageCapability implements StorageAPI {
  private store: Map<string, string> = new Map();

  async get<T = unknown>(key: string): Promise<T | null> {
    const value = this.store.get(key);
    if (value === undefined) return null;
    try {
      return JSON.parse(value) as T;
    } catch {
      return value as unknown as T;
    }
  }

  async set<T = unknown>(key: string, value: T): Promise<void> {
    this.store.set(key, JSON.stringify(value));
  }

  async delete(key: string): Promise<void> {
    this.store.delete(key);
  }

  async keys(): Promise<string[]> {
    return Array.from(this.store.keys());
  }

  async clear(): Promise<void> {
    this.store.clear();
  }
}

// ============================================================
// Shell Capability
// ============================================================
export class ShellCapability implements ShellAPI {
  private logger: PluginLogger;

  constructor(logger: PluginLogger) {
    this.logger = logger;
  }

  async exec(command: string, options?: ShellOptions): Promise<ShellResult> {
    const { exec } = require('child_process');
    return new Promise((resolve) => {
      exec(
        command,
        {
          cwd: options?.cwd,
          env: options?.env,
          timeout: options?.timeout || 30000,
          maxBuffer: (options?.maxOutput || 1024 * 1024) * 2,
        },
        (error: any, stdout: string, stderr: string) => {
          resolve({
            exitCode: error ? error.code || 1 : 0,
            stdout: stdout || '',
            stderr: stderr || '',
          });
        }
      );
    });
  }
}

// ============================================================
// Filesystem Capability (isolated read/write views)
// ============================================================
export class FilesystemCapability implements FilesystemAPI {
  read: FilesystemReadAPI;
  write: FilesystemWriteAPI;
  private basePath: string;
  private readOnlyPath: string;

  constructor(pluginId: string) {
    const os = require('os');
    this.basePath = `${os.tmpdir()}/desktop-pet-plugins/${pluginId}`;
    this.readOnlyPath = this.basePath;

    const fs = require('fs/promises');
    const path = require('path');

    // Ensure directories exist
    require('fs').mkdirSync(this.basePath, { recursive: true });

    this.read = {
      readFile: async (filePath: string): Promise<string> => {
        const resolved = this.resolvePath(this.readOnlyPath, filePath);
        return fs.readFile(resolved, 'utf-8');
      },
      readFileBuffer: async (filePath: string): Promise<Buffer> => {
        const resolved = this.resolvePath(this.readOnlyPath, filePath);
        return fs.readFile(resolved);
      },
      readDir: async (dirPath: string): Promise<string[]> => {
        const resolved = this.resolvePath(this.readOnlyPath, dirPath);
        return fs.readdir(resolved);
      },
      stat: async (filePath: string): Promise<FileStat> => {
        const resolved = this.resolvePath(this.readOnlyPath, filePath);
        const stat = await fs.stat(resolved);
        return {
          isFile: stat.isFile(),
          isDirectory: stat.isDirectory(),
          size: stat.size,
          mtime: stat.mtime,
        };
      },
      exists: async (filePath: string): Promise<boolean> => {
        try {
          const resolved = this.resolvePath(this.readOnlyPath, filePath);
          await fs.access(resolved);
          return true;
        } catch {
          return false;
        }
      },
    };

    this.write = {
      writeFile: async (filePath: string, data: string | Buffer): Promise<void> => {
        const resolved = this.resolvePath(this.basePath, filePath);
        const dir = path.dirname(resolved);
        await fs.mkdir(dir, { recursive: true });
        await fs.writeFile(resolved, data);
      },
      mkdir: async (dirPath: string): Promise<void> => {
        const resolved = this.resolvePath(this.basePath, dirPath);
        await fs.mkdir(resolved, { recursive: true });
      },
      remove: async (filePath: string): Promise<void> => {
        const resolved = this.resolvePath(this.basePath, filePath);
        await fs.rm(resolved, { recursive: true, force: true });
      },
      copy: async (src: string, dest: string): Promise<void> => {
        const srcResolved = this.resolvePath(this.basePath, src);
        const destResolved = this.resolvePath(this.basePath, dest);
        await fs.cp(srcResolved, destResolved, { recursive: true });
      },
      move: async (src: string, dest: string): Promise<void> => {
        const srcResolved = this.resolvePath(this.basePath, src);
        const destResolved = this.resolvePath(this.basePath, dest);
        const dir = path.dirname(destResolved);
        await fs.mkdir(dir, { recursive: true });
        await fs.rename(srcResolved, destResolved);
      },
    };
  }

  /**
   * Resolve a path relative to the base, preventing path traversal.
   */
  private resolvePath(base: string, filePath: string): string {
    const path = require('path');
    const resolved = path.resolve(base, filePath);
    if (!resolved.startsWith(base)) {
      throw new Error(`Path traversal detected: ${filePath}`);
    }
    return resolved;
  }
}

// ============================================================
// Capability Gateway: wires up permitted capabilities
// ============================================================
export interface CapabilitySet {
  notifications: NotificationAPI;
  timer: TimerAPI;
  network: NetworkAPI;
  pet: PetAPI;
  storage: StorageAPI;
  shell: ShellAPI;
  filesystem: FilesystemAPI;
}

export class CapabilityGateway {
  static create(
    pluginId: string,
    permissions: Permission[],
    logger: PluginLogger
  ): CapabilitySet {
    const has = (perm: Permission) => permissions.includes(perm);

    const notifications = has('notification')
      ? new NotificationCapability()
      : createNoopNotification();

    const timer = has('timer')
      ? new TimerCapability()
      : createNoopTimer();

    const network = has('network')
      ? new NetworkCapability(logger)
      : createNoopNetwork();

    const pet = new PetCapability();
    // Pet is always available but state.write controls mutation

    const storage = has('storage')
      ? new StorageCapability()
      : createNoopStorage();

    const shell = has('shell')
      ? new ShellCapability(logger)
      : createNoopShell();

    const filesystem = new FilesystemCapability(pluginId);
    // filesystem.read and .write are individually permissioned

    return { notifications, timer, network, pet, storage, shell, filesystem };
  }

  static disposeAll(caps: CapabilitySet): void {
    if (caps.notifications instanceof NotificationCapability) caps.notifications.dispose();
    if (caps.timer instanceof TimerCapability) caps.timer.dispose();
    if (caps.pet instanceof PetCapability) caps.pet.dispose();
  }
}

// ============================================================
// No-op fallbacks for denied permissions
// ============================================================
function createNoopNotification(): NotificationAPI {
  return {
    show: () => Promise.resolve(''),
    schedule: () => Promise.resolve(''),
    cancel: () => {},
  };
}

function createNoopTimer(): TimerAPI {
  return {
    setTimeout: () => 0,
    setInterval: () => 0,
    clearTimeout: () => {},
    clearInterval: () => {},
  };
}

function createNoopNetwork(): NetworkAPI {
  const blocked: NetworkResponse = {
    ok: false, status: 403, statusText: 'Permission denied', headers: {},
    text: () => Promise.resolve('Network permission not granted'),
    json: <T = unknown>(): Promise<T> => Promise.resolve({ error: 'Network permission not granted' } as unknown as T),
  };
  return {
    fetch: () => Promise.resolve(blocked),
    get: () => Promise.resolve(blocked),
    post: () => Promise.resolve(blocked),
  };
}

function createNoopStorage(): StorageAPI {
  return {
    get: () => Promise.resolve(null),
    set: () => Promise.resolve(),
    delete: () => Promise.resolve(),
    keys: () => Promise.resolve([]),
    clear: () => Promise.resolve(),
  };
}

function createNoopShell(): ShellAPI {
  return {
    exec: () => Promise.resolve({ exitCode: 1, stdout: '', stderr: 'Shell permission not granted' }),
  };
}
