import {
  BadgeCheck,
  Briefcase,
  Coffee,
  Gamepad2,
  LayoutGrid,
  Settings,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { categories } from '../data/plugins';

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  LayoutGrid,
  Briefcase,
  Coffee,
  Gamepad2,
  Settings,
  BadgeCheck,
};

export function CategoryNav() {
  const [searchParams] = useSearchParams();
  const activeCategory = searchParams.get('category') || 'all';

  return (
    <nav className="category-nav" aria-label="插件分类">
      {categories.map((category) => {
        const Icon = iconMap[category.icon];
        const isActive = activeCategory === category.id;
        return (
          <Link
            key={category.id}
            to={`/search?category=${category.id}`}
            className={`category-nav-item ${isActive ? 'active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            {Icon && <Icon size={18} aria-hidden="true" />}
            <span>{category.name}</span>
          </Link>
        );
      })}
    </nav>
  );
}
