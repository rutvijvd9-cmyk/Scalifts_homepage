import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import applicationDevelopmentData from '@/data/pages/application-development.json';

const page = applicationDevelopmentData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/application-development' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/application-development',
  },
};

export default function ApplicationDevelopmentServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
