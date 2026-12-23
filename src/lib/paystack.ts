import { BUNDLES, normalizeGhanaPhone, type DataOrder } from '@/lib/store';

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

export async function paystackFetchRecentXdgOrders(perPage = 40): Promise<DataOrder[]> {
  if (!isPaystackConfigured()) return [];
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim() || '';
  try {
    const res = await fetch(
      `https://api.paystack.co/transaction?perPage=${perPage}&status=success`,
      { headers: { Authorization: `Bearer ${secret}` }, cache: 'no-store' }
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !Array.isArray(json?.data)) return [];

    const mapped: DataOrder[] = [];
    for (const tx of json.data as Record<string, unknown>[]) {
      const ref = String(tx.reference || '').trim();
      if (!ref.toUpperCase().startsWith('XDG-')) continue;
      if (String(tx.status || '') !== 'success') continue;

      const meta = (tx.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}) as {
        customerName?: string;
        phone?: string;
        bundleId?: string;
        tier?: string;
      };
      const rawPhone = String(meta.phone || '').trim();
      const bundleId = String(meta.bundleId || '').trim();
      if (!rawPhone || !bundleId) continue;

      const bundle = BUNDLES.find((b) => b.id === bundleId);
      const totalPaid =
        typeof tx.amount === 'number' ? Number((tx.amount / 100).toFixed(2)) : bundle?.retailPrice || 0;
      const tier = meta.tier === 'agent' ? 'agent' : 'retail';
      const unitPrice = bundle ? (tier === 'agent' ? bundle.agentPrice : bundle.retailPrice) : totalPaid;

      mapped.push({
        id: `ps-${String(tx.id || ref)}`,
        reference: ref,
        customerName: meta.customerName ? String(meta.customerName).trim() : undefined,
        phone: normalizeGhanaPhone(rawPhone),
        network: bundle?.network || 'YELLO',
        bundleId: bundle?.id || bundleId,
        bundleTitle: bundle?.title || bundleId.toUpperCase(),
        volumeLabel: bundle?.volumeLabel || '',
        tier,
        unitPrice,
        gatewayFee: Math.max(0, Number((totalPaid - unitPrice).toFixed(2))),
        totalPaid,
        method: 'momo',
        status: 'ON HOLD',
        batchId: 'PS-SYNC',
        portalId: 'Paystack',
        position: 0,
        portal: 'Paystack Verified',
        createdAt: String(tx.paid_at || tx.created_at || new Date().toISOString()),
      });
    }
    return mapped;
  } catch (err) {
    console.error('paystackFetchRecentXdgOrders warning:', err);
    return [];
  }
}
