import type { Metadata } from 'next';
import { AdminConsoleClient } from '@/components/AdminConsoleClient';

export const metadata: Metadata = {
  title: 'Admin Console | XpressDataGH',
  description:
    'Operations and reseller command center for XpressDataGH: overview KPIs, live orders, customer wallets, resellers, and payouts.',
};

export default function AdminPage() {
  return <AdminConsoleClient />;
}