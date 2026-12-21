export function isPaystackConfigured(): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY?.trim();
  return Boolean(key && !key.includes('xxxxxxxx'));
}

export async function paystackInitializeTransaction(params: {
  email: string;
  amountGhs: number;
  reference: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}) {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || '';
  const res = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      email: params.email,
      amount: Math.round(params.amountGhs * 100),
      currency: 'GHS',
      reference: params.reference,
      callback_url: params.callbackUrl,
      channels: ['mobile_money', 'card'],
      metadata: params.metadata,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && Boolean(data?.status), status: res.status, data };
}

export async function paystackVerifyTransaction(reference: string) {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || '';
  const res = await fetch(
    `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: {
        Authorization: `Bearer ${secret}`,
      },
      cache: 'no-store',
    }
  );
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok && Boolean(data?.status), status: res.status, data };
}