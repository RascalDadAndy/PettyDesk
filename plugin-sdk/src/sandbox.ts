import { NodeVM } from 'vm2';
import type { PluginContext, Permission, PluginManifest, PluginLogger } from './types';
import { CapabilityGateway, type CapabilitySet } from './capabilities';

/**
 * PluginSandbox creates a secure vm2 NodeVM sandbox for each plugin.
 * It injects the PluginContext with only permitted capabilities.
 */
export class PluginSandbox {
  private vm: NodeVM | null = null;
  private caps: CapabilitySet | null = null;
  private pluginModule: any = null;

  constructor(
    private pluginId: string,
    private permissions: Permission[],
    private manifest: PluginManifest,
    private logger: PluginLogger
  ) {}

  /**
   * Initialize the sandbox and load the plugin module.
   */
  async load(code: string, filename: string): Promise<any> {
    // Create capabilities based on permissions
    this.caps = CapabilityGateway.create(
      this.pluginId,
      this.permissions,
      this.logger
    );

    // Build the context that will be frozen and injected
    const ctx: PluginContext = {
      manifest: this.manifest,
      logger: this.logger,
      notifications: this.caps.notifications,
      timer: this.caps.timer,
      network: this.caps.network,
      pet: this.caps.pet,
      storage: this.caps.storage,
      shell: this.caps.shell,
      filesystem: this.caps.filesystem,
      emit: (event: string, payload?: unknown) => {
        this.logger.debug(`emit event: ${event}`, payload);
        if (typeof process !== 'undefined' && process.send) {
          process.send({ type: 'plugin:event', pluginId: this.pluginId, event, payload });
        }
      },
      broadcast: (event: string, payload?: unknown) => {
        this.logger.debug(`broadcast event: ${event}`, payload);
        if (typeof process !== 'undefined' && process.send) {
          process.send({ type: 'plugin:broadcast', pluginId: this.pluginId, event, payload });
        }
      },
    };

    // Create the VM with the frozen context
    this.vm = new NodeVM({
      console: 'inherit',
      sandbox: { ctx: Object.freeze(ctx) },
      require: {
        external: true,
        builtin: ['*'],
        context: 'sandbox',
      },
      env: {},
      timeout: 30000, // 30s execution timeout per invocation
      eval: false,
      wasm: false,
    });

    this.pluginModule = this.vm.run(code, filename);
    return this.pluginModule;
  }

  /**
   * Get the injected context.
   */
  getContext(): PluginContext {
    return (this.vm as any)?.sandbox?.ctx || this.caps;
  }

  /**
   * Get the capabilities for disposal.
   */
  getCapabilities(): CapabilitySet | null {
    return this.caps;
  }

  /**
   * Destroy the sandbox and clean up resources.
   */
  dispose(): void {
    if (this.caps) {
      CapabilityGateway.disposeAll(this.caps);
      this.caps = null;
    }
    this.vm = null;
    this.pluginModule = null;
  }
}
