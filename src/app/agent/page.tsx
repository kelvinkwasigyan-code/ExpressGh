import type { Metadata } from 'next';
import { AgentAuthClient } from '@/components/AgentAuthClient';

export const metadata: Metadata = {
  title: 'Become an Agent | Sign In or Register | XpressDataGH',
  description:
    'Sign in or register as an Express DataGh reseller agent for wholesale bundle rates and 0%-fee wallet checkout.',
};

export default function AgentPage() {
  return <AgentAuthClient />;
}