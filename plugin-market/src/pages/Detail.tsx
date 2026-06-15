import { ArrowLeft, Calendar, CheckCircle, Download, Loader2, User, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchPluginById } from '../api/market';
import { PermissionList } from '../components/PermissionList';
import { StarRating } from '../components/StarRating';
import { useHostPlugin } from '../hooks/useHostPlugin';
import type { MarketPlugin } from '../types/market';

export function Detail() {
  const { id } = useParams<{ id: string }>();
  const [plugin, setPlugin] = useState<MarketPlugin | null>(null);
  const [loading, setLoading] = useState(true);
  const { installFromUrl, status, error, reset, isAvailable } = useHostPlugin();

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchPluginById(id).then((result) => {
      if (cancelled) return;
      setPlugin(result || null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  const handleInstall = async () => {
    if (!plugin) return;
    const success = await installFromUrl(plugin.downloadUrl);
    if (success) {
      setTimeout(() => reset(), 2500);
    }
  };

  if (loading) {
    return (
      <div className="detail-page loading">
        <div className="detail-skeleton" />
      </div>
    );
  }

  if (!plugin) {
    return (
      <div className="detail-page empty">
        <p>插件不存在或已被下架</p>
        <Link to="/search" className="back-link">
          <ArrowLeft size={16} aria-hidden="true" />
          返回市场
        </Link>
      </div>
    );
  }

  const formatDate = (date: string) => new Date(date).toLocaleDateString('zh-CN');
  const formatCount = (count: number) => count.toLocaleString('zh-CN');

  return (
    <div className="detail-page">
      <Link to="/search" className="back-link">
        <ArrowLeft size={16} aria-hidden="true" />
        返回市场
      </Link>

      <section className="detail-header">
        <img src={plugin.iconUrl} alt="" className="detail-icon" />
        <div className="detail-info">
          <h1>{plugin.name}</h1>
          <p className="detail-desc">{plugin.description}</p>
          <div className="detail-meta">
            <StarRating rating={plugin.rating} />
            <span className="detail-downloads">
              <Download size={14} aria-hidden="true" />
              {formatCount(plugin.downloadCount)} 次下载
            </span>
            <span className="detail-version">v{plugin.version}</span>
          </div>
          <div className="detail-author-row">
            <User size={14} aria-hidden="true" />
            <span>{plugin.author}</span>
            <span className="detail-date">
              <Calendar size={14} aria-hidden="true" />
              更新于 {formatDate(plugin.updatedAt)}
            </span>
          </div>
        </div>
        <div className="detail-actions">
          <button
            type="button"
            className={`install-button ${status}`}
            onClick={handleInstall}
            disabled={status === 'installing' || status === 'success'}
          >
            {status === 'idle' && '安装插件'}
            {status === 'installing' && (
              <>
                <Loader2 size={18} className="spin" aria-hidden="true" />
                安装中…
              </>
            )}
            {status === 'success' && (
              <>
                <CheckCircle size={18} aria-hidden="true" />
                已安装
              </>
            )}
            {status === 'error' && (
              <>
                <XCircle size={18} aria-hidden="true" />
                重试安装
              </>
            )}
          </button>
          {!isAvailable && (
            <span className="host-hint">当前在浏览器预览，安装将模拟成功</span>
          )}
          {error && <p className="install-error">{error}</p>}
        </div>
      </section>

      <section className="detail-section">
        <h2>标签</h2>
        <div className="tag-list">
          {plugin.tags.map((tag) => (
            <span key={tag} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </section>

      <section className="detail-section">
        <h2>权限说明</h2>
        <p className="section-subtitle">安装后，插件将获得以下权限：</p>
        <PermissionList permissions={plugin.permissions} />
      </section>

      <section className="detail-section">
        <h2>版本信息</h2>
        <dl className="detail-dl">
          <div>
            <dt>当前版本</dt>
            <dd>v{plugin.version}</dd>
          </div>
          <div>
            <dt>最低宿主版本</dt>
            <dd>v{plugin.minHostVersion}</dd>
          </div>
          <div>
            <dt>发布日期</dt>
            <dd>{formatDate(plugin.releasedAt)}</dd>
          </div>
          <div>
            <dt>最近更新</dt>
            <dd>{formatDate(plugin.updatedAt)}</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
