import { NextResponse } from 'next/server';
import { BUNDLES, PROMO_UNTIL, getWalletBalance } from '@/lib/store';

export async function GET() {
  return NextResponse.json({
    promoUntil: PROMO_UNTIL,
    walletBalance: getWalletBalance(),
    bundles: BUNDLES,
  });
}
