import { NextResponse } from 'next/server';
import { isPaystackConfigured, paystackVerifyTransaction } from '@/lib/paystack';
import { fulfillStoreOrder } from '@/lib/order-fulfillment';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    if (!isPaystackConfigured()) {
      return NextResponse.json(
        { error: 'PAYSTACK_SECRET_KEY is not configured.' },
        { status: 503 }
      );
    }

    const { searchParams } = new URL(request.url);
    const reference = searchParams.get('reference')?.trim();
    if (!reference) {
      return NextResponse.json({ error: 'Reference is required.' }, { status: 400 });
    }

    const result = await paystackVerifyTransaction(reference);
    if (!result.ok) {
      return NextResponse.json(
        { error: result.data?.message || 'Verification failed.' },
        { status: result.status || 400 }
      );
    }

    const tx = result.data?.data || {};
    const paid = tx.status === 'success';
    const verifiedRef = String(tx.reference || reference).trim();
    const meta = (tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}) as {
      customerName?: string;
      phone?: string;
      bundleId?: string;
      tier?: string;
      agentId?: string;
      agentSlug?: string;
      agentName?: string;
      customUnitPrice?: number | string;
    };

    let fulfilledOrder = null;
    if (paid && meta.phone && meta.bundleId) {
      const parsedCustomPrice = Number(meta.customUnitPrice);
      const fulfillRes = await fulfillStoreOrder({
        customerName: String(meta.customerName || '').trim() || undefined,
        agentName: String(meta.agentName || '').trim() || undefined,
        agentId: String(meta.agentId || '').trim() || undefined,
        agentSlug: String(meta.agentSlug || '').trim() || undefined,
        customUnitPrice: Number.isFinite(parsedCustomPrice) && parsedCustomPrice > 0 ? parsedCustomPrice : undefined,
        phone: String(meta.phone).trim(),
        bundleId: String(meta.bundleId).trim(),
        method: 'momo',
        tier: meta.tier === 'agent' ? 'agent' : 'retail',
        reference: verifiedRef,
        bypassKillswitchForPaidOrder: true,
      });
      if (fulfillRes.ok && fulfillRes.order) {
        fulfilledOrder = fulfillRes.order;
      }
    }

    return NextResponse.json({
      paid,
      status: tx.status,
      reference: verifiedRef,
      amountGhs: typeof tx.amount === 'number' ? tx.amount / 100 : null,
      channel: tx.channel || null,
      metadata: meta,
      order: fulfilledOrder,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to verify Paystack transaction.' },
      { status: 500 }
    );
  }
}
