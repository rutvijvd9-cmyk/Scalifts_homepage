import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageViewTracker } from '@/components/analytics/PageViewTracker';
import '@/styles/globals.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.scalifts.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Scalifts | E-commerce, Technology & Business Growth Partner',
    template: '%s',
  },
  description:
    'Scalifts brings commerce, growth, technology, sales and support together with dedicated partnership.',
  icons: {
    icon: '/logos/logo.webp',
  },
  openGraph: {
    type: 'website',
    siteName: 'Scalifts',
    images: ['/logos/logo.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/logos/logo.webp'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const orgJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Scalifts',
    url: siteUrl,
    logo: `${siteUrl}/logos/logo.webp`,
    slogan: 'Your Growth. Our Mission.',
    foundingDate: '2026-04',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bhavnagar',
      addressRegion: 'Gujarat',
      addressCountry: 'IN',
    },
  };

  const siteJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Scalifts',
    url: siteUrl,
  };

  return (
    <html lang="en">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }} />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <Suspense fallback={null}>
          <PageViewTracker />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
