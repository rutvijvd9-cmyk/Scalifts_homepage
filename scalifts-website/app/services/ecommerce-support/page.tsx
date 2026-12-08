import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import ecommerceSupportData from '@/data/pages/ecommerce-support.json';

const page = ecommerceSupportData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/ecommerce-support' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/ecommerce-support',
  },
};

export default function EcommerceSupportServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
