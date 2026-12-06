import type { Metadata } from 'next';
import { InternalPortal } from '@/components/internal/InternalPortal';

export const metadata: Metadata = {
  title: 'Internal Access | Scalifts',
  robots: {
    index: false,
    follow: false,
  },
};

export default function InternalLoginPage() {
  return <InternalPortal />;
}
