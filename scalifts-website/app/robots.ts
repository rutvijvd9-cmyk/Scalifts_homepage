import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || 'https://scalifts.com';
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/internal_login'] },
      { userAgent: 'GPTBot', disallow: '/' },
      { userAgent: 'Google-Extended', disallow: '/' },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
