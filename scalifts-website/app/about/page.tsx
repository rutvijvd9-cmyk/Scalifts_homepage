import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import aboutData from '@/data/pages/about.json';

const page = aboutData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/about' },
};

export default function AboutPage() {
  return <LegacySceneHost page={page} />;
}
