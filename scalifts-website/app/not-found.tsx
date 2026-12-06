import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '760px', margin: '80px auto', padding: '0 24px' }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
          404 — Page Not Found
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '48px', fontWeight: 500, margin: '0 0 16px' }}>
          This page could not be found.
        </h1>
        <p style={{ color: 'var(--scalifts-muted)', lineHeight: 1.7, marginBottom: '28px' }}>
          The link may have moved or been typed incorrectly. Explore our capabilities or start a conversation below.
        </p>
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
          <Link href="/" style={{ padding: '12px 20px', backgroundColor: 'var(--scalifts-navy)', color: 'var(--scalifts-ivory)', textDecoration: 'none', fontSize: '14px' }}>
            Back to Home
          </Link>
          <Link href="/capabilities" style={{ padding: '12px 20px', border: '1px solid var(--scalifts-border)', color: 'var(--scalifts-charcoal)', textDecoration: 'none', fontSize: '14px' }}>
            Explore Capabilities
          </Link>
          <Link href="/contact" style={{ padding: '12px 20px', border: '1px solid var(--scalifts-border)', color: 'var(--scalifts-charcoal)', textDecoration: 'none', fontSize: '14px' }}>
            Contact Us
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
