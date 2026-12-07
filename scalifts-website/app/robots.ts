import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.scalifts.com';
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/internal_login'] },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
