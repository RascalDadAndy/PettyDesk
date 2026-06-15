import { Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { SearchBar } from './SearchBar';

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleSearch = (value: string) => {
    const params = new URLSearchParams();
    if (value) params.set('q', value);
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="layout">
      <header className="app-header">
        <div className="header-inner">
          <Link to="/" className="brand">
            <Sparkles className="brand-icon" size={24} aria-hidden="true" />
            <span>插件市场</span>
          </Link>
          {location.pathname !== '/' && (
            <div className="header-search">
              <SearchBar onSearch={handleSearch} />
            </div>
          )}
        </div>
      </header>
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <p>桌面宠物 · 插件市场</p>
      </footer>
    </div>
  );
}
