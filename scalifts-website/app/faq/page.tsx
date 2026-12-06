import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { SiteHeader } from '@/components/layout/SiteHeader';

export const metadata: Metadata = {
  title: 'Frequently Asked Questions | Scalifts',
  description: 'Clear answers about Scalifts services, India-based 24/7 support, e-commerce management, custom CRM, and engagement models.',
  alternates: { canonical: '/faq' },
};

const FAQS = [
  {
    q: 'What is Scalifts?',
    a: 'Scalifts is an India-based e-commerce, technology, digital growth, sales, and customer support partner headquartered in Bhavnagar, Gujarat. Founded in April 2026, Scalifts helps brands in India, Australia, the USA, and Europe build, operate, and scale under one dedicated team.',
  },
  {
    q: 'Where is Scalifts located and which time zones do you support?',
    a: 'Scalifts is based in Bhavnagar, Gujarat, India, and operates with 24/7 support coverage to align with business hours across India (IST), Australia (AEST/AWST), Europe and the UK (CET/GMT), and the United States (EST/PST).',
  },
  {
    q: 'Can we engage Scalifts for a single service or full outsourcing?',
    a: 'Both. You can start with a single capability—such as Shopify store development, Amazon or Flipkart management, custom CRM development, or WhatsApp Business API integration—or engage a dedicated multi-function team covering commerce, marketing, sales, and support.',
  },
  {
    q: 'What is the difference between SEO, AEO, and GEO?',
    a: 'SEO optimizes your website to rank in traditional search engines like Google and Bing. AEO (Answer Engine Optimization) structures clear, direct answers for featured snippets and voice/answer engines. GEO (Generative Engine Optimization) ensures AI platforms like ChatGPT, Perplexity, and Google AI Overviews accurately understand and cite your brand.',
  },
  {
    q: 'How do I start a project or book a consultation?',
    a: 'Visit our consultation studio on the Contact page to select your required capabilities, business type, and timeline. Every submission receives a unique reference number and is reviewed directly by the Scalifts team.',
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQS.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };

  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '56px 24px' }}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
        <p style={{ textTransform: 'uppercase', letterSpacing: '0.12em', fontSize: '12px', color: 'var(--scalifts-bronze)', margin: '0 0 8px' }}>
          Answers &amp; Clarity
        </p>
        <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: '46px', fontWeight: 500, margin: '0 0 32px' }}>
          Frequently Asked Questions
        </h1>

        <div style={{ display: 'grid', gap: '20px' }}>
          {FAQS.map((item) => (
            <section
              key={item.q}
              style={{
                border: '1px solid var(--scalifts-border)',
                backgroundColor: 'var(--scalifts-sandstone)',
                padding: '24px',
              }}
            >
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '24px', fontWeight: 500, margin: '0 0 10px' }}>
                {item.q}
              </h2>
              <p style={{ margin: 0, color: 'var(--scalifts-muted)', lineHeight: 1.7 }}>{item.a}</p>
            </section>
          ))}
        </div>

        <div style={{ marginTop: '36px' }}>
          <Link
            href="/contact"
            style={{
              display: 'inline-block',
              padding: '12px 20px',
              backgroundColor: 'var(--scalifts-navy)',
              color: 'var(--scalifts-ivory)',
              textDecoration: 'none',
              fontSize: '14px',
            }}
          >
            Start a Conversation →
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
