import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { divisions, getDivision, getServicesByDivision } from '@/data/catalog';

export function generateStaticParams() {
  return divisions.map((d) => ({ division: d.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ division: string }> }): Promise<Metadata> {
  const { division } = await params;
  const item = getDivision(division);
  if (!item) return {};
  return {
    title: item.title,
    description: `${item.name} — ${item.h1} Explore Scalifts capabilities and request a tailored consultation.`,
    alternates: { canonical: `/capabilities/${division}` },
  };
}

export default async function DivisionPage({ params }: { params: Promise<{ division: string }> }) {
  const { division } = await params;
  const item = getDivision(division);
  if (!item) notFound();
  const list = getServicesByDivision(item.slug);

  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '56px 24px' }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: '13px', color: 'var(--scalifts-muted)', marginBottom: '20px' }}>
          <Link href="/" style={{ color: 'inherit' }}>Home</Link> / <Link href="/capabilities" style={{ color: 'inherit' }}>Capabilities</Link> / {item.name}
        </nav>

        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '48px', fontWeight: 500, margin: '0 0 14px' }}>
          {item.h1}
        </h1>
        <p style={{ color: 'var(--scalifts-muted)', maxWidth: '640px', lineHeight: 1.7, marginBottom: '40px' }}>
          Explore our dedicated {item.name.toLowerCase()} services designed to integrate directly into your operations.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
          {list.map((svc) => (
            <Link
              key={svc.slug}
              href={`/services/${svc.slug}`}
              style={{
                border: '1px solid var(--scalifts-border)',
                backgroundColor: 'var(--scalifts-sandstone)',
                padding: '24px',
                textDecoration: 'none',
                color: 'var(--scalifts-charcoal)',
                display: 'grid',
                gap: '8px',
              }}
            >
              <strong style={{ fontFamily: 'var(--font-serif)', fontSize: '22px', fontWeight: 500 }}>
                {svc.title.replace(' | Scalifts', '')}
              </strong>
              <span style={{ fontSize: '14px', color: 'var(--scalifts-muted)' }}>{svc.h1}</span>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
