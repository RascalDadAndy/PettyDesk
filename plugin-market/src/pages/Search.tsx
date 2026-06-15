import { SearchX } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchPlugins } from '../api/market';
import { CategoryNav } from '../components/CategoryNav';
import { PluginCard } from '../components/PluginCard';
import { SearchBar } from '../components/SearchBar';
import type { MarketPlugin } from '../types/market';

export function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const category = searchParams.get('category') || 'all';
  const q = searchParams.get('q') || '';

  const [plugins, setPlugins] = useState<MarketPlugin[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchPlugins({ category, q }).then((result) => {
      if (cancelled) return;
      setPlugins(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [category, q]);

  const handleSearch = (value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set('q', value);
    else next.delete('q');
    setSearchParams(next);
    setLoading(true);
  };

  return (
    <div className="search-page">
      <section className="search-hero">
        <h1>搜索插件</h1>
        <SearchBar defaultValue={q} onSearch={handleSearch} />
      </section>

      <section className="section">
        <CategoryNav />
      </section>

      <section className="section">
        <div className="section-header">
          <h2>
            {q ? `「${q}」的搜索结果` : category === 'all' ? '全部插件' : `${category} 类插件`}
          </h2>
          <span className="result-count">{loading ? '加载中...' : `共 ${plugins.length} 个`}</span>
        </div>

        {loading ? (
          <div className="plugin-grid skeleton-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="plugin-card skeleton" />
            ))}
          </div>
        ) : plugins.length > 0 ? (
          <div className="plugin-grid">
            {plugins.map((plugin) => (
              <PluginCard key={plugin.id} plugin={plugin} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <SearchX size={48} aria-hidden="true" />
            <p>没有找到相关插件</p>
            <span>换个关键词或分类试试</span>
          </div>
        )}
      </section>
    </div>
  );
}
