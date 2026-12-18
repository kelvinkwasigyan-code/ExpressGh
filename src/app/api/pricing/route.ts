import { NextResponse } from 'next/server';
import { BUNDLES, PROMO_UNTIL, getWalletBalance } from '@/lib/store';
import { bsFetchBundles, isBundleServerConfigured } from '@/lib/bundle-server';

export async function GET() {
  let wholesaleBundles: unknown = null;

  if (isBundleServerConfigured()) {
    try {
      const res = await bsFetchBundles();
      if (res.ok) {
        wholesaleBundles = res.data;
      }
    } catch (err) {
      console.error('Bundle Server pricing fetch warning:', err);
    }
  }

  return NextResponse.json({
    promoUntil: PROMO_UNTIL,
    walletBalance: getWalletBalance(),
    bundles: BUNDLES,
    wholesaleBundles,
  });
}
