import type { Metadata } from 'next';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Scalifts | E-commerce, Technology & Business Growth Partner',
    template: '%s',
  },
  description:
    'Scalifts brings commerce, growth, technology, sales and support together with dedicated partnership.',
  icons: {
    icon: '/logos/logo.webp',
  },
  openGraph: {
    type: 'website',
    siteName: 'Scalifts',
    images: ['/logos/logo.webp'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
