import type { Metadata } from 'next';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Terms of Service | Scalifts',
  description: 'Terms governing use of the Scalifts website and business enquiry submissions.',
  alternates: { canonical: '/terms-of-service' },
};

export default function TermsOfServicePage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '56px 24px', lineHeight: 1.75 }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
          Legal
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '46px', fontWeight: 500, margin: '0 0 24px' }}>
          Terms of Service
        </h1>
        <p>
          By accessing scalifts.com, you agree to use this website for lawful business and informational purposes only.
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, marginTop: '32px' }}>
          1. Scope of Information
        </h2>
        <p>
          Service descriptions, guides, and timelines published on this website are informational. Formal project scope, pricing, and delivery terms are governed by a separate written agreement signed with Scalifts.
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, marginTop: '32px' }}>
          2. Intellectual Property
        </h2>
        <p>
          All original copy, visual designs, and interactive scenes on this website belong to Scalifts and may not be reproduced or redistributed without written permission.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
