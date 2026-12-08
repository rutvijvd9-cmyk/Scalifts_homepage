import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { QuickEnquiryForm } from '@/components/forms/QuickEnquiryForm';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { getService, getServicesByDivision, services } from '@/data/catalog';

const customServiceSlugs = new Set(['shopify', 'amazon', 'seo', 'aeo', 'geo', 'ecommerce-websites', 'meta-advertising', 'ai-chatbots', 'whatsapp-api', 'custom-crm', 'website-optimization', 'application-development', 'customer-support', 'ecommerce-support', 'saas-support']);

export function generateStaticParams() {
  return services
    .filter((s) => !customServiceSlugs.has(s.slug))
    .map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const svc = getService(slug);
  if (!svc) return {};
  const name = svc.title.replace(' | Scalifts', '');
  return {
    title: svc.title,
    description: `${name} by Scalifts — ${svc.h1} Dedicated India-based execution for global brands. Request a consultation.`,
    alternates: { canonical: `/services/${slug}` },
  };
}

export default async function ServicePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const svc = getService(slug);
  if (!svc) notFound();

  const related = getServicesByDivision(svc.division).filter((s) => s.slug !== svc.slug);
  const serviceName = svc.title.replace(' | Scalifts', '');
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: serviceName,
    serviceType: svc.divisionName,
    provider: { '@type': 'Organization', name: 'Scalifts' },
    description: svc.h1,
  };

  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '1040px', margin: '0 auto', padding: '56px 24px', display: 'grid', gap: '40px' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div>
          <nav aria-label="Breadcrumb" style={{ fontSize: '13px', color: 'var(--scalifts-muted)', marginBottom: '18px' }}>
            <Link href="/" style={{ color: 'inherit' }}>Home</Link> /{' '}
            <Link href="/capabilities" style={{ color: 'inherit' }}>Capabilities</Link> /{' '}
            <Link href={`/capabilities/${svc.division}`} style={{ color: 'inherit' }}>{svc.divisionName}</Link> /{' '}
            <span>{serviceName}</span>
          </nav>

          <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
            {svc.divisionName}
          </p>
          <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '46px', fontWeight: 500, margin: '0 0 14px' }}>
            {svc.h1}
          </h1>
          <p style={{ maxWidth: '680px', color: 'var(--scalifts-muted)', lineHeight: 1.7 }}>
            Scalifts delivers {serviceName.toLowerCase()} as part of an integrated partnership spanning strategy, execution and ongoing operational support.
          </p>
        </div>

        <QuickEnquiryForm defaultInterest={serviceName} sourcePage={`/services/${svc.slug}`} />

        {related.length > 0 ? (
          <section style={{ borderTop: '1px solid var(--scalifts-border)', paddingTop: '28px' }}>
            <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 500, margin: '0 0 14px' }}>
              Related {svc.divisionName} Services
            </h2>
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/services/${r.slug}`}
                  style={{
                    border: '1px solid var(--scalifts-border)',
                    padding: '10px 14px',
                    textDecoration: 'none',
                    color: 'var(--scalifts-charcoal)',
                    fontSize: '14px',
                  }}
                >
                  {r.title.replace(' | Scalifts', '')}
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter />
    </>
  );
}
