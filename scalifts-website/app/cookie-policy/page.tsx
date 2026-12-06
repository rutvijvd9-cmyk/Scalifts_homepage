import type { Metadata } from 'next';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Cookie Policy | Scalifts',
  description: 'Information about cookies and browser storage used on the Scalifts website.',
  alternates: { canonical: '/cookie-policy' },
};

export default function CookiePolicyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '56px 24px', lineHeight: 1.75 }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
          Legal
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '46px', fontWeight: 500, margin: '0 0 24px' }}>
          Cookie Policy
        </h1>
        <p>
          Public pages on scalifts.com do not currently set advertising or third-party tracking cookies. Essential browser session storage is used only on the internal staff portal.
        </p>
        <p>
          If analytics or conversion measurement tools are enabled in the future, this policy will be updated and appropriate consent controls will be presented.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
