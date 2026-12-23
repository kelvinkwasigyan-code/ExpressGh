import type { Metadata } from 'next';
import { BuyPageClient } from '@/components/BuyPageClient';
import { getMergedCatalogBundles } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Buy Data & Digital Services | Express DataGh (XpressDataGh.com)',
  description:
    'Buy MTN, Telecel, and AirtelTigo data bundles, Mashup, Bulk SMS, Airtime, WAEC/BECE checkers, TV subscriptions, and gift cards 24/7.',
};

export default async function BuyPage() {
  const initialBundles = await getMergedCatalogBundles({ includeInactive: false });
  return <BuyPageClient initialBundles={initialBundles} />;
}