import type { MetadataRoute } from 'next';
import { articles, divisions, services } from '@/data/catalog';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.scalifts.com';
  const staticRoutes = [
    '',
    '/about',
    '/capabilities',
    '/services',
    '/solutions',
    '/industries',
    '/insights',
    '/faq',
    '/contact',
    '/privacy-policy',
    '/terms-of-service',
    '/cookie-policy',
  ];

  return [
    ...staticRoutes.map((route) => ({ url: `${base}${route}` })),
    ...divisions.map((d) => ({ url: `${base}/capabilities/${d.slug}` })),
    ...services.map((s) => ({ url: `${base}/services/${s.slug}` })),
    ...articles.map((a) => ({ url: `${base}/insights/${a.slug}` })),
  ];
}
