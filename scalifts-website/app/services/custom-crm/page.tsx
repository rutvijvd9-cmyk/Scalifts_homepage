import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import customCrmData from '@/data/pages/custom-crm.json';

const page = customCrmData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/custom-crm' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/custom-crm',
  },
};

export default function CustomCrmServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
