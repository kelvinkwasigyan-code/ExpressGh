import { NextResponse } from 'next/server';
import { PROMO_UNTIL, getWalletBalance } from '@/lib/store';
import { getMergedCatalogBundles } from '@/lib/catalog';
import {
  bsFetchBundles,
  bsFetchWalletBalance,
  isBundleServerConfigured,
} from '@/lib/bundle-server';

export const dynamic = 'force-dynamic';

export async function GET() {
  let wholesaleBundles: unknown = null;
  let stockWalletBalance: number | null = null;
  const stockApiWalletActive = isBundleServerConfigured();

  if (stockApiWalletActive) {
    try {
      const [bundlesRes, walletRes] = await Promise.all([
        bsFetchBundles().catch(() => null),
        bsFetchWalletBalance().catch(() => null),
      ]);
      if (bundlesRes) {
        wholesaleBundles = bundlesRes;
      }
      if (walletRes?.ok && typeof walletRes.balance === 'number') {
        stockWalletBalance = walletRes.balance;
      }
    } catch (err) {
      console.error('Bundle Server pricing fetch warning:', err);
    }
  }

  const liveBundles = await getMergedCatalogBundles({ includeInactive: false });

  return NextResponse.json({
    promoUntil: PROMO_UNTIL,
    walletBalance: stockWalletBalance ?? getWalletBalance(),
    stockApiWalletActive,
    stockWalletBalance,
    bundles: liveBundles,
    wholesaleBundles,
  });
}
