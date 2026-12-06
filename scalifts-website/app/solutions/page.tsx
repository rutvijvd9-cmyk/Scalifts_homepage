import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import solutionsData from '@/data/pages/solutions.json';

const page = solutionsData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/solutions' },
};

export default function SolutionsPage() {
  return <LegacySceneHost page={page} />;
}
