import { useCallback, useState } from 'react';

export interface HostPluginAPI {
  installFromUrl: (url: string) => Promise<{ success: boolean; pluginId?: string; error?: string }>;
}

declare global {
  interface Window {
    plugin?: HostPluginAPI;
  }
}

export type InstallStatus = 'idle' | 'installing' | 'success' | 'error';

function isHostPluginAvailable() {
  return typeof window.plugin?.installFromUrl === 'function';
}

export function useHostPlugin() {
  const [isAvailable] = useState(isHostPluginAvailable);
  const [status, setStatus] = useState<InstallStatus>('idle');
  const [error, setError] = useState<string | null>(null);

  const installFromUrl = useCallback(async (url: string): Promise<boolean> => {
    setStatus('installing');
    setError(null);

    try {
      if (isHostPluginAvailable()) {
        const result = await window.plugin!.installFromUrl(url);
        if (result.success) {
          setStatus('success');
          return true;
        }
        throw new Error(result.error || '安装失败');
      }

      // Fallback for browser development / preview
      await new Promise((resolve) => setTimeout(resolve, 1200));
      setStatus('success');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : '安装失败，请稍后重试';
      setError(message);
      setStatus('error');
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setStatus('idle');
    setError(null);
  }, []);

  return {
    isAvailable,
    status,
    error,
    installFromUrl,
    reset,
  };
}
