import { NextResponse } from 'next/server';
import { BUNDLES, PROMO_UNTIL, getWalletBalance } from '@/lib/store';
import {
  bsFetchBundles,
  bsFetchWalletBalance,
  isBundleServerConfigured,
} from '@/lib/bundle-server';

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
      if (bundlesRes?.ok) {
        wholesaleBundles = bundlesRes.data;
      }
      if (walletRes?.ok && typeof walletRes.balance === 'number') {
        stockWalletBalance = walletRes.balance;
      }
    } catch (err) {
      console.error('Bundle Server pricing fetch warning:', err);
    }
  }

  return NextResponse.json({
    promoUntil: PROMO_UNTIL,
    walletBalance: stockWalletBalance ?? getWalletBalance(),
    stockApiWalletActive,
    stockWalletBalance,
    bundles: BUNDLES,
    wholesaleBundles,
  });
}
