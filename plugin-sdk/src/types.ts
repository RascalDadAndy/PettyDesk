// ============================================================
// Plugin SDK Type Definitions
// ============================================================

/** Permissions a plugin can request */
export type Permission =
  | 'notification'
  | 'timer'
  | 'network'
  | 'pet.state.read'
  | 'pet.state.write'
  | 'storage'
  | 'shell'
  | 'filesystem.read'
  | 'filesystem.write';

/** Plugin manifest as defined in manifest.json */
export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  main: string;
  permissions: Permission[];
  minHostVersion?: string;
  maxHostVersion?: string;
  icon?: string;
  homepage?: string;
  repository?: string;
  license?: string;
  triggers?: TriggerConfig[];
}

/** Trigger configuration for event-driven activation */
export interface TriggerConfig {
  event: string;
  handler: string;
  description?: string;
}

/** The plugin context injected into the sandbox */
export interface PluginContext {
  /** Plugin metadata */
  manifest: PluginManifest;

  /** Logger instance scoped to this plugin */
  logger: PluginLogger;

  /** Notifications capability */
  notifications: NotificationAPI;

  /** Timer capability */
  timer: TimerAPI;

  /** Network capability (with IP filtering) */
  network: NetworkAPI;

  /** Pet state access */
  pet: PetAPI;

  /** Storage capability (key-value, isolated per plugin) */
  storage: StorageAPI;

  /** Shell capability */
  shell: ShellAPI;

  /** Filesystem capability */
  filesystem: FilesystemAPI;

  /** Emit an event to the host */
  emit(event: string, payload?: unknown): void;

  /** Inter-plugin messaging */
  broadcast(event: string, payload?: unknown): void;
}

/** Plugin logger interface */
export interface PluginLogger {
  debug(...args: unknown[]): void;
  info(...args: unknown[]): void;
  warn(...args: unknown[]): void;
  error(...args: unknown[]): void;
}

/** Notification API */
export interface NotificationAPI {
  show(title: string, body: string, options?: NotificationOptions): Promise<string>;
  schedule(title: string, body: string, delayMs: number, options?: NotificationOptions): Promise<string>;
  cancel(id: string): void;
}

export interface NotificationOptions {
  urgency?: 'low' | 'normal' | 'critical';
  icon?: string;
  actions?: NotificationAction[];
}

export interface NotificationAction {
  id: string;
  label: string;
}

/** Timer API */
export interface TimerAPI {
  setTimeout(callback: () => void, delayMs: number): number;
  setInterval(callback: () => void, intervalMs: number): number;
  clearTimeout(id: number): void;
  clearInterval(id: number): void;
}

/** Network API with IP filtering */
export interface NetworkAPI {
  fetch(url: string, options?: FetchOptions): Promise<NetworkResponse>;
  get(url: string, headers?: Record<string, string>): Promise<NetworkResponse>;
  post(url: string, body: unknown, headers?: Record<string, string>): Promise<NetworkResponse>;
}

export interface FetchOptions {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  timeout?: number;
}

export interface NetworkResponse {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  text(): Promise<string>;
  json<T = unknown>(): Promise<T>;
}

/** Pet state API */
export interface PetAPI {
  state: PetState;
  say(message: string): void;
  setMood(mood: string): void;
  setAnimation(animation: string): void;
  on(event: string, handler: (payload?: unknown) => void): void;
  off(event: string, handler: (payload?: unknown) => void): void;
}

export interface PetState {
  name: string;
  mood: string;
  animation: string;
  position: { x: number; y: number };
  visible: boolean;
  accessories: string[];
  [key: string]: unknown;
}

/** Storage API (isolated per plugin) */
export interface StorageAPI {
  get<T = unknown>(key: string): Promise<T | null>;
  set<T = unknown>(key: string, value: T): Promise<void>;
  delete(key: string): Promise<void>;
  keys(): Promise<string[]>;
  clear(): Promise<void>;
}

/** Shell API */
export interface ShellAPI {
  exec(command: string, options?: ShellOptions): Promise<ShellResult>;
}

export interface ShellOptions {
  cwd?: string;
  env?: Record<string, string>;
  timeout?: number;
  maxOutput?: number;
}

export interface ShellResult {
  exitCode: number;
  stdout: string;
  stderr: string;
}

/** Filesystem API with isolated views */
export interface FilesystemAPI {
  read: FilesystemReadAPI;
  write: FilesystemWriteAPI;
}

export interface FilesystemReadAPI {
  readFile(path: string): Promise<string>;
  readFileBuffer(path: string): Promise<Buffer>;
  readDir(path: string): Promise<string[]>;
  stat(path: string): Promise<FileStat>;
  exists(path: string): Promise<boolean>;
}

export interface FilesystemWriteAPI {
  writeFile(path: string, data: string | Buffer): Promise<void>;
  mkdir(path: string): Promise<void>;
  remove(path: string): Promise<void>;
  copy(src: string, dest: string): Promise<void>;
  move(src: string, dest: string): Promise<void>;
}

export interface FileStat {
  isFile: boolean;
  isDirectory: boolean;
  size: number;
  mtime: Date;
}

/** Plugin lifecycle hooks */
export interface PluginHooks {
  onActivate?(ctx: PluginContext): void | Promise<void>;
  onDeactivate?(): void | Promise<void>;
  onEvent?(event: string, payload?: unknown): void | Promise<void>;
  onConfigChange?(config: Record<string, unknown>): void | Promise<void>;
  onPetStateChange?(state: PetState): void | Promise<void>;
  onUninstall?(): void | Promise<void>;
}

/** Plugin module shape (exported from index.js) */
export interface PluginModule extends PluginHooks {
  manifest?: PluginManifest;
}

/** Plugin instance state */
export type PluginState = 'unloaded' | 'loaded' | 'activated' | 'deactivated' | 'error';

/** Plugin runtime status */
export interface PluginStatus {
  id: string;
  name: string;
  version: string;
  state: PluginState;
  permissions: Permission[];
  activatedAt?: number;
  error?: string;
}

/** Signature envelope in signature.json */
export interface SignatureEnvelope {
  pluginId: string;
  version: string;
  algorithm: string;
  manifestHash: string;
  signature: string;
  timestamp: number;
}
