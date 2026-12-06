import type { MetadataRoute } from 'next';
import { articles, divisions, services } from '@/data/catalog';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://scalifts.com';
  const staticRoutes = ['', '/about', '/capabilities', '/solutions', '/insights', '/contact'];

  return [
    ...staticRoutes.map((route) => ({ url: `${base}${route}` })),
    ...divisions.map((d) => ({ url: `${base}/capabilities/${d.slug}` })),
    ...services.map((s) => ({ url: `${base}/services/${s.slug}` })),
    ...articles.map((a) => ({ url: `${base}/insights/${a.slug}` })),
  ];
}
