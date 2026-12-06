import type { Metadata } from 'next';
import { LegacySceneHost, type LegacyPageData } from '@/components/animations/LegacySceneHost';
import faqData from '@/data/pages/faq.json';

const page = faqData as LegacyPageData;

export const metadata: Metadata = {
  title: page.title,
  description: page.description,
  alternates: { canonical: '/faq' },
};

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: [
    {
      '@type': 'Question',
      name: 'What is Scalifts?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scalifts is an India-based e-commerce, technology, digital growth, sales, and customer support partner headquartered in Bhavnagar, Gujarat. Founded in April 2026, Scalifts helps brands in India, Australia, the USA, and Europe build, operate, and scale under one dedicated team.',
      },
    },
    {
      '@type': 'Question',
      name: 'Where is Scalifts located and which time zones do you support?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Scalifts is based in Bhavnagar, Gujarat, India, and operates with 24/7 support coverage to align with business hours across India (IST), Australia (AEST/AWST), Europe and the UK (CET/GMT), and the United States (EST/PST).',
      },
    },
    {
      '@type': 'Question',
      name: 'Can we engage Scalifts for a single service or full outsourcing?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Both. You can start with a single capability—such as Shopify store development, Amazon or Flipkart management, custom CRM development, or WhatsApp Business API integration—or engage a dedicated multi-function team covering commerce, marketing, sales, and support.',
      },
    },
    {
      '@type': 'Question',
      name: 'What is the difference between SEO, AEO, and GEO?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'SEO optimizes your website to rank in traditional search engines like Google and Bing. AEO (Answer Engine Optimization) structures clear, direct answers for featured snippets and voice/answer engines. GEO (Generative Engine Optimization) ensures AI platforms like ChatGPT, Perplexity, and Google AI Overviews accurately understand and cite your brand.',
      },
    },
    {
      '@type': 'Question',
      name: 'How do I start a project or book a consultation?',
      acceptedAnswer: {
        '@type': 'Answer',
        text: 'Visit our consultation studio on the Contact page to select your required capabilities, business type, and timeline. Every submission receives a unique reference number and is reviewed directly by the Scalifts team.',
      },
    },
  ],
};

export default function FaqPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <LegacySceneHost page={page} />
    </>
  );
}
