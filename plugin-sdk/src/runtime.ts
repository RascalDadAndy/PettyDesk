import { EventEmitter } from 'events';
import type {
  PluginManifest,
  PluginContext,
  PluginModule,
  PluginState,
  PluginStatus,
  PluginHooks,
  Permission,
} from './types';
import { PluginLoader, type LoadResult } from './loader';
import { PluginSandbox } from './sandbox';
import { createLogger } from './logger';

/**
 * PluginRuntime manages the full lifecycle of a plugin:
 * load -> activate -> deactivate -> uninstall
 */
export class PluginRuntime extends EventEmitter {
  private state: PluginState = 'unloaded';
  private manifest: PluginManifest | null = null;
  private sandbox: PluginSandbox | null = null;
  private hooks: PluginHooks = {};
  private context: PluginContext | null = null;
  private loadResult: LoadResult | null = null;
  private activatedAt: number | null = null;
  private error: string | null = null;

  /**
   * Load a plugin from a .dpk file path.
   */
  async load(dpkPath: string, verifySignatures = true): Promise<LoadResult> {
    if (this.state !== 'unloaded') {
      throw new Error(`Cannot load plugin: current state is ${this.state}`);
    }

    try {
      this.loadResult = await PluginLoader.load(dpkPath, verifySignatures);
      this.manifest = this.loadResult.manifest;
      this.state = 'loaded';
      this.emit('loaded', this.getStatus());
      return this.loadResult;
    } catch (e: any) {
      this.state = 'error';
      this.error = e.message;
      this.emit('error', e);
      throw e;
    }
  }

  /**
   * Activate the plugin: create sandbox, inject capabilities, call onActivate.
   */
  async activate(): Promise<void> {
    if (this.state !== 'loaded') {
      throw new Error(`Cannot activate plugin: current state is ${this.state}`);
    }

    if (!this.loadResult || !this.manifest) {
      throw new Error('No plugin loaded');
    }

    try {
      const logger = createLogger(this.manifest.id);

      // Create sandbox
      this.sandbox = new PluginSandbox(
        this.manifest.id,
        this.manifest.permissions,
        this.manifest,
        logger
      );

      // Load plugin code into sandbox
      const pluginModule: PluginModule = await this.sandbox.load(
        this.loadResult.code,
        this.manifest.main
      );

      // Extract hooks
      this.hooks = {
        onActivate: pluginModule.onActivate,
        onDeactivate: pluginModule.onDeactivate,
        onEvent: pluginModule.onEvent,
        onConfigChange: pluginModule.onConfigChange,
        onPetStateChange: pluginModule.onPetStateChange,
        onUninstall: pluginModule.onUninstall,
      };

      // Get context reference
      this.context = this.sandbox.getContext();

      // Call onActivate if defined
      if (this.hooks.onActivate) {
        await this.hooks.onActivate(this.context);
      }

      this.activatedAt = Date.now();
      this.state = 'activated';
      logger.info('Plugin activated successfully');
      this.emit('activated', this.getStatus());
    } catch (e: any) {
      this.state = 'error';
      this.error = e.message;
      this.emit('error', e);
      throw e;
    }
  }

  /**
   * Deactivate the plugin: call onDeactivate, dispose sandbox.
   */
  async deactivate(): Promise<void> {
    if (this.state !== 'activated') {
      throw new Error(`Cannot deactivate plugin: current state is ${this.state}`);
    }

    try {
      // Call onDeactivate hook
      if (this.hooks.onDeactivate) {
        await this.hooks.onDeactivate();
      }

      // Dispose sandbox (cleans up timers, intervals, etc.)
      if (this.sandbox) {
        this.sandbox.dispose();
        this.sandbox = null;
      }

      this.state = 'deactivated';
      this.activatedAt = null;
      this.emit('deactivated', this.getStatus());
    } catch (e: any) {
      this.state = 'error';
      this.error = e.message;
      this.emit('error', e);
      throw e;
    }
  }

  /**
   * Uninstall the plugin: call onUninstall, full cleanup.
   */
  async uninstall(): Promise<void> {
    if (this.state === 'activated') {
      await this.deactivate();
    }

    try {
      // Call onUninstall hook
      if (this.hooks.onUninstall) {
        await this.hooks.onUninstall();
      }

      // Full cleanup
      if (this.sandbox) {
        this.sandbox.dispose();
        this.sandbox = null;
      }

      this.hooks = {};
      this.context = null;
      this.manifest = null;
      this.loadResult = null;
      this.state = 'unloaded';

      this.emit('uninstalled', this.getStatus());
    } catch (e: any) {
      this.state = 'error';
      this.error = e.message;
      this.emit('error', e);
      throw e;
    }
  }

  /**
   * Dispatch an event to the plugin's onEvent handler.
   */
  async dispatchEvent(event: string, payload?: unknown): Promise<void> {
    if (this.state !== 'activated' || !this.hooks.onEvent) return;

    try {
      await this.hooks.onEvent(event, payload);
    } catch (e: any) {
      this.emit('eventError', { event, payload, error: e.message });
    }
  }

  /**
   * Notify plugin of config changes.
   */
  async notifyConfigChange(config: Record<string, unknown>): Promise<void> {
    if (this.state !== 'activated' || !this.hooks.onConfigChange) return;

    try {
      await this.hooks.onConfigChange(config);
    } catch (e: any) {
      this.emit('error', e);
    }
  }

  /**
   * Notify plugin of pet state changes.
   */
  async notifyPetStateChange(state: any): Promise<void> {
    if (this.state !== 'activated' || !this.hooks.onPetStateChange) return;

    try {
      await this.hooks.onPetStateChange(state);
    } catch (e: any) {
      this.emit('error', e);
    }
  }

  /**
   * Get current status of this plugin.
   */
  getStatus(): PluginStatus {
    return {
      id: this.manifest?.id || 'unknown',
      name: this.manifest?.name || 'Unknown',
      version: this.manifest?.version || '0.0.0',
      state: this.state,
      permissions: this.manifest?.permissions || [],
      activatedAt: this.activatedAt || undefined,
      error: this.error || undefined,
    };
  }

  /**
   * Get the plugin manifest.
   */
  getManifest(): PluginManifest | null {
    return this.manifest;
  }

  /**
   * Get current state.
   */
  getState(): PluginState {
    return this.state;
  }
}
