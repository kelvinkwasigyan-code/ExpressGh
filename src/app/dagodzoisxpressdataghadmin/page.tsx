import type { Metadata } from 'next';
import { AdminConsoleClient } from '@/components/AdminConsoleClient';

export const metadata: Metadata = {
  title: 'Administrative Console | XpressDataGH',
  description: 'Operations and agent command center for XpressDataGH.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminPage() {
  return <AdminConsoleClient />;
}
