import { NextResponse } from 'next/server';
import { fulfillStoreOrder } from '@/lib/order-fulfillment';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.method === 'wallet') {
      return NextResponse.json(
        { error: 'Wallet checkout is disabled. All payments must go through Paystack.' },
        { status: 400 }
      );
    }
    const res = await fulfillStoreOrder({
      customerName: String(body?.customerName || '').trim(),
      customerEmail: String(body?.customerEmail || '').trim(),
      agentName: String(body?.agentName || '').trim(),
      phone: String(body?.phone || '').trim(),
      bundleId: String(body?.bundleId || '').trim(),
      method: 'momo',
      tier: body?.tier === 'agent' ? 'agent' : 'retail',
      reference: body?.reference ? String(body.reference).trim() : undefined,
    });

    if (!res.ok || !res.order) {
      return NextResponse.json(
        { error: res.error || 'Could not process your order.', walletBalance: res.walletBalance },
        { status: res.statusCode || 400 }
      );
    }

    return NextResponse.json({
      success: true,
      alreadyExists: Boolean(res.alreadyExists),
      order: res.order,
      walletBalance: res.walletBalance,
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not process your order. Please try again.' },
      { status: 500 }
    );
  }
}
