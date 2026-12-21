import { NextResponse } from 'next/server';
import { isPaystackConfigured, paystackVerifyTransaction } from '@/lib/paystack';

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
    return NextResponse.json({
      paid: tx.status === 'success',
      status: tx.status,
      reference: tx.reference,
      amountGhs: typeof tx.amount === 'number' ? tx.amount / 100 : null,
      channel: tx.channel || null,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to verify Paystack transaction.' },
      { status: 500 }
    );
  }
}