import { plugins } from '../data/plugins';
import type { MarketPlugin } from '../types/market';

export interface PluginListParams {
  category?: string;
  q?: string;
}

const API_BASE = '/api/market';
const USE_MOCK = import.meta.env.VITE_USE_MOCK_API !== 'false';

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function mockFetchPlugins(params: PluginListParams = {}): Promise<MarketPlugin[]> {
  await delay(300);

  let result = [...plugins];
  if (params.category && params.category !== 'all') {
    result = result.filter((p) => p.category === params.category);
  }
  if (params.q) {
    const keyword = params.q.toLowerCase().trim();
    result = result.filter(
      (p) =>
        p.name.toLowerCase().includes(keyword) ||
        p.tags.some((tag) => tag.toLowerCase().includes(keyword)) ||
        p.description.toLowerCase().includes(keyword)
    );
  }
  return result.sort((a, b) => b.downloadCount - a.downloadCount);
}

async function mockFetchPluginById(id: string): Promise<MarketPlugin | undefined> {
  await delay(200);
  return plugins.find((p) => p.id === id);
}

export async function fetchPlugins(params: PluginListParams = {}): Promise<MarketPlugin[]> {
  if (USE_MOCK) {
    return mockFetchPlugins(params);
  }

  const searchParams = new URLSearchParams();
  if (params.category && params.category !== 'all') searchParams.set('category', params.category);
  if (params.q) searchParams.set('q', params.q);

  const response = await fetch(`${API_BASE}/plugins?${searchParams.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch plugins: ${response.status}`);
  }
  return response.json();
}

export async function fetchPluginById(id: string): Promise<MarketPlugin | undefined> {
  if (USE_MOCK) {
    return mockFetchPluginById(id);
  }

  const response = await fetch(`${API_BASE}/plugins/${encodeURIComponent(id)}`);
  if (response.status === 404) return undefined;
  if (!response.ok) {
    throw new Error(`Failed to fetch plugin: ${response.status}`);
  }
  return response.json();
}
