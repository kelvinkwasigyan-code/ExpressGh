import type { Metadata } from 'next';
import { AgentDashboardClient } from '@/components/AgentDashboardClient';

export const metadata: Metadata = {
  title: 'Agent Store | Seller Dashboard | XpressDataGH',
  description:
    'Manage your Express DataGh agent store, wholesale products, result checkers, transactions, withdrawals, promo codes, SMS tools, and sub-agents.',
};

export default function AgentDashboardPage() {
  return <AgentDashboardClient />;
}