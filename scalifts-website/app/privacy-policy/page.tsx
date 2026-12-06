import type { Metadata } from 'next';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Privacy Policy | Scalifts',
  description: 'How Scalifts collects, uses, and protects business enquiry data under Indian, GDPR, and Australian privacy standards.',
  alternates: { canonical: '/privacy-policy' },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '56px 24px', lineHeight: 1.75 }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
          Legal
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '46px', fontWeight: 500, margin: '0 0 24px' }}>
          Privacy Policy
        </h1>
        <p>
          Scalifts (&ldquo;we&rdquo;, &ldquo;our&rdquo;, &ldquo;us&rdquo;), based in Bhavnagar, Gujarat, India, respects your privacy and processes business enquiry information transparently.
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, marginTop: '32px' }}>
          1. Information We Collect
        </h2>
        <p>
          When you submit an enquiry or consultation brief on our website, we collect your name, business email, optional phone number, company name, website, and project requirements solely to respond to your request.
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, marginTop: '32px' }}>
          2. How We Use &amp; Protect Data
        </h2>
        <p>
          Enquiry records are stored in an access-controlled PostgreSQL database and used only by authorized Scalifts personnel for business communication and service delivery. We do not sell or rent your data to third parties.
        </p>
        <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500, marginTop: '32px' }}>
          3. International Rights (GDPR, Australian Privacy Act &amp; India DPDP)
        </h2>
        <p>
          Visitors from Europe, the UK, Australia, and India may request access to, correction of, or deletion of their enquiry data at any time by contacting us through our consultation page.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
