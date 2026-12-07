import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import ecommerceWebsitesData from '@/data/pages/ecommerce-websites.json';

const page = ecommerceWebsitesData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/ecommerce-websites' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/ecommerce-websites',
  },
};

export default function EcommerceWebsitesServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
