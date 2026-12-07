import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import metaAdvertisingData from '@/data/pages/meta-advertising.json';

const page = metaAdvertisingData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/meta-advertising' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/meta-advertising',
  },
};

export default function MetaAdvertisingServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
