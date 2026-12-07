import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import whatsappApiData from '@/data/pages/whatsapp-api.json';

const page = whatsappApiData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/whatsapp-api' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/whatsapp-api',
  },
};

export default function WhatsappApiServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
