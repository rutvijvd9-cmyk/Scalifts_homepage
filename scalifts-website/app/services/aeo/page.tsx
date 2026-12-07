import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import aeoData from '@/data/pages/aeo.json';

const page = aeoData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/aeo' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/aeo',
  },
};

export default function AeoServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
