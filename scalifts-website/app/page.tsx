import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import homeData from '@/data/pages/home.json';

const page = homeData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/' },
};

export default function HomePage() {
  return <LegacySceneHost page={page} />;
}
