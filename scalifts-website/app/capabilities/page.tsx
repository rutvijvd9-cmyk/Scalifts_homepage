import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { divisions, getServicesByDivision } from '@/data/catalog';

export const metadata: Metadata = {
  title: 'Business Services & Capabilities | Scalifts',
  description: 'One partnership. Many capabilities across commerce, growth, technology, sales and support.',
  alternates: { canonical: '/capabilities' },
};

export default function CapabilitiesPage() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '56px 24px' }}>
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)' }}>
          Five Business Divisions
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '48px', fontWeight: 500, margin: '8px 0 18px' }}>
          One partnership. Many capabilities.
        </h1>
        <p style={{ maxWidth: '680px', color: 'var(--scalifts-muted)', lineHeight: 1.7, marginBottom: '44px' }}>
          Scalifts unites five operational divisions so your brand, technology, customer acquisition and support work together as one connected system.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {divisions.map((div) => {
            const list = getServicesByDivision(div.slug);
            return (
              <section
                key={div.slug}
                style={{
                  border: '1px solid var(--scalifts-border)',
                  backgroundColor: 'var(--scalifts-sandstone)',
                  padding: '28px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)', fontSize: '26px', fontWeight: 500 }}>
                  <Link href={`/capabilities/${div.slug}`} style={{ color: 'var(--scalifts-charcoal)', textDecoration: 'none' }}>
                    {div.name}
                  </Link>
                </h2>
                <p style={{ margin: 0, color: 'var(--scalifts-muted)', fontSize: '14px' }}>{div.h1}</p>
                <ul style={{ margin: '8px 0 0', paddingLeft: '18px', display: 'grid', gap: '6px', fontSize: '14px' }}>
                  {list.map((svc) => (
                    <li key={svc.slug}>
                      <Link href={`/services/${svc.slug}`} style={{ color: 'var(--scalifts-navy)', textDecoration: 'none' }}>
                        {svc.title.replace(' | Scalifts', '')}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
