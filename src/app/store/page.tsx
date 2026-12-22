import type { Metadata } from 'next';
import { BuyPageClient } from '@/components/BuyPageClient';

export const metadata: Metadata = {
  title: 'Buy Data & Digital Services | Express DataGh (XpressDataGh.com)',
  description:
    'Buy MTN, Telecel, and AirtelTigo data bundles, Mashup, Bulk SMS, Airtime, WAEC/BECE checkers, TV subscriptions, and gift cards 24/7.',
};

export default function BuyPage() {
  return <BuyPageClient />;
}