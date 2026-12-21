import { NextResponse } from 'next/server';
import { isPaystackConfigured, paystackInitializeTransaction } from '@/lib/paystack';

export async function POST(request: Request) {
  try {
    if (!isPaystackConfigured()) {
      return NextResponse.json(
        { error: 'PAYSTACK_SECRET_KEY is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const email = String(body?.email || 'customer@xpressdatagh.com').trim();
    const amountGhs = Number(body?.amountGhs || 0);
    const reference = String(body?.reference || `XDG-${Date.now()}`).trim();
    const callbackUrl = body?.callbackUrl ? String(body.callbackUrl) : undefined;

    if (!Number.isFinite(amountGhs) || amountGhs <= 0) {
      return NextResponse.json({ error: 'Invalid payment amount.' }, { status: 400 });
    }

    const result = await paystackInitializeTransaction({
      email,
      amountGhs,
      reference,
      callbackUrl,
      metadata: body?.metadata && typeof body.metadata === 'object' ? body.metadata : undefined,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.data?.message || 'Could not initialize Paystack transaction.' },
        { status: result.status || 400 }
      );
    }

    return NextResponse.json({
      authorizationUrl: result.data?.data?.authorization_url,
      accessCode: result.data?.data?.access_code,
      reference: result.data?.data?.reference || reference,
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to initialize Paystack checkout.' },
      { status: 500 }
    );
  }
}