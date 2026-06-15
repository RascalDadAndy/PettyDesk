import type { PluginLogger } from './types';

/**
 * Creates a logger instance isolated to a specific plugin.
 * All log messages are prefixed with the plugin ID.
 */
export function createLogger(pluginId: string): PluginLogger {
  const prefix = `[${pluginId}]`;

  const formatArgs = (args: unknown[]): unknown[] => {
    // Insert timestamp and plugin prefix
    const timestamp = new Date().toISOString();
    return [`${timestamp} ${prefix}`, ...args];
  };

  return {
    debug(...args: unknown[]): void {
      // debug goes to stdout in dev, suppressed in production
      if (process.env.NODE_ENV !== 'production') {
        console.debug(...formatArgs(args));
      }
    },

    info(...args: unknown[]): void {
      console.info(...formatArgs(args));
    },

    warn(...args: unknown[]): void {
      console.warn(...formatArgs(args));
    },

    error(...args: unknown[]): void {
      console.error(...formatArgs(args));
    },
  };
}
