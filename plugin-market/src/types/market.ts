export interface MarketPlugin {
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  iconUrl: string;
  downloadUrl: string;
  rating: number;
  downloadCount: number;
  category: string;
  tags: string[];
  releasedAt: string;
  updatedAt: string;
  permissions: string[];
  minHostVersion: string;
}

export interface MarketCategory {
  id: string;
  name: string;
  icon: string;
}
