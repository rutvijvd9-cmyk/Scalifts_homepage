import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import contactData from '@/data/pages/contact.json';

const page = contactData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/contact' },
};

export default function ContactPage() {
  return <LegacySceneHost page={page} />;
}
