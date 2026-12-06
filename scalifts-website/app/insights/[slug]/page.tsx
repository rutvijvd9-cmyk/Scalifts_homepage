import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { articles, getArticle } from '@/data/catalog';

export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return {};
  return {
    title: article.title,
    description: `${article.h1} — Practical business guide from Scalifts.`,
    alternates: { canonical: `/insights/${slug}` },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.h1,
    publisher: { '@type': 'Organization', name: 'Scalifts' },
  };

  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '56px 24px' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <nav aria-label="Breadcrumb" style={{ fontSize: '13px', color: 'var(--scalifts-muted)', marginBottom: '24px' }}>
          <Link href="/" style={{ color: 'inherit' }}>Home</Link> / <Link href="/insights" style={{ color: 'inherit' }}>Insights</Link> / {article.h1}
        </nav>

        <article
          style={{ lineHeight: 1.8, fontSize: '17px' }}
          dangerouslySetInnerHTML={{ __html: article.html }}
        />

        <div style={{ marginTop: '48px', paddingTop: '24px', borderTop: '1px solid var(--scalifts-border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <Link href="/insights" style={{ color: 'var(--scalifts-navy)' }}>Back to Insights</Link>
          <Link href="/contact" style={{ color: 'var(--scalifts-bronze)', fontWeight: 500 }}>Start a Conversation →</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
