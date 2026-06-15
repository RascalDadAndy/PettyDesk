import { Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { MarketPlugin } from '../types/market';
import { StarRating } from './StarRating';

interface PluginCardProps {
  plugin: MarketPlugin;
}

export function PluginCard({ plugin }: PluginCardProps) {
  const formatCount = (count: number) => {
    if (count >= 10000) return `${(count / 10000).toFixed(1)}w`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
    return count.toString();
  };

  return (
    <Link to={`/plugin/${plugin.id}`} className="plugin-card">
      <img src={plugin.iconUrl} alt="" className="plugin-card-icon" loading="lazy" />
      <div className="plugin-card-body">
        <h3 className="plugin-card-title">{plugin.name}</h3>
        <p className="plugin-card-desc">{plugin.description}</p>
        <div className="plugin-card-meta">
          <StarRating rating={plugin.rating} />
          <span className="download-count">
            <Download size={14} aria-hidden="true" />
            {formatCount(plugin.downloadCount)}
          </span>
          <span className="plugin-author">{plugin.author}</span>
        </div>
      </div>
    </Link>
  );
}
