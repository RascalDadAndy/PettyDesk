import { ArrowRight, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { fetchPlugins } from '../api/market';
import { CategoryNav } from '../components/CategoryNav';
import { PluginCard } from '../components/PluginCard';
import { SearchBar } from '../components/SearchBar';
import { featuredPluginIds } from '../data/plugins';
import type { MarketPlugin } from '../types/market';

export function Home() {
  const [featured, setFeatured] = useState<MarketPlugin[]>([]);
  const [categories, setCategories] = useState<MarketPlugin[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const all = await fetchPlugins();
      if (cancelled) return;
      setFeatured(all.filter((p) => featuredPluginIds.includes(p.id)));
      setCategories(all.slice(0, 6));
      setLoading(false);
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSearch = (value: string) => {
    const params = new URLSearchParams();
    if (value) params.set('q', value);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="home-page">
      <section className="hero-section">
        <h1>发现让宠物更贴心的插件</h1>
        <p>天气提醒、专注计时、邮件通知……为你的桌面宠物扩展无限可能</p>
        <div className="hero-search">
          <SearchBar onSearch={handleSearch} />
        </div>
      </section>

      <section className="section">
        <CategoryNav />
      </section>

      <section className="section">
        <div className="section-header">
          <h2>
            <TrendingUp size={22} aria-hidden="true" />
            编辑推荐
          </h2>
          <Link to="/search" className="section-link">
            查看全部
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {loading ? (
          <div className="plugin-grid skeleton-grid">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="plugin-card skeleton" />
            ))}
          </div>
        ) : (
          <div className="plugin-grid">
            {featured.map((plugin) => (
              <PluginCard key={plugin.id} plugin={plugin} />
            ))}
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <h2>热门下载</h2>
          <Link to="/search" className="section-link">
            查看全部
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        {loading ? (
          <div className="plugin-grid skeleton-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="plugin-card skeleton" />
            ))}
          </div>
        ) : (
          <div className="plugin-grid">
            {categories.map((plugin) => (
              <PluginCard key={plugin.id} plugin={plugin} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
