import { Search } from 'lucide-react';
import { useState } from 'react';

interface SearchBarProps {
  defaultValue?: string;
  placeholder?: string;
  onSearch: (value: string) => void;
}

export function SearchBar({ defaultValue = '', placeholder = '搜索插件名称、标签...', onSearch }: SearchBarProps) {
  const [value, setValue] = useState(defaultValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(value.trim());
  };

  return (
    <form className="search-bar" onSubmit={handleSubmit} role="search">
      <Search className="search-icon" size={18} aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={placeholder}
        aria-label="搜索插件"
      />
      <button type="submit" className="search-button">
        搜索
      </button>
    </form>
  );
}
