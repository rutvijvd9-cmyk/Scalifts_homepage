import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import websiteOptimizationData from '@/data/pages/website-optimization.json';

const page = websiteOptimizationData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/website-optimization' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/website-optimization',
  },
};

export default function WebsiteOptimizationServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
