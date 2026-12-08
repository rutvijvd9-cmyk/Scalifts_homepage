import type { Metadata } from 'next';
import { InternalPortal } from '@/components/internal/InternalPortal';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Internal Access | Scalifts',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function InternalPortalPage() {
  return <InternalPortal />;
}
