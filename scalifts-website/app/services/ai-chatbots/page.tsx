import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import aiChatbotsData from '@/data/pages/ai-chatbots.json';

const page = aiChatbotsData as LegacyPageData & { jsonLd: string };

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/services/ai-chatbots' },
  openGraph: {
    title: page.title,
    description: page.description,
    url: '/services/ai-chatbots',
  },
};

export default function AiChatbotsServicePage() {
  return (
    <>
      {page.jsonLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: page.jsonLd }} />
      ) : null}
      <LegacySceneHost page={page} />
    </>
  );
}
