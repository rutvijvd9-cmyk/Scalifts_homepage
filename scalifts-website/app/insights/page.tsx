import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import insightsData from '@/data/pages/insights.json';

const page = insightsData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/insights' },
};

export default function InsightsPage() {
  return <LegacySceneHost page={page} />;
}
