import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { fulfillStoreOrder } from '@/lib/order-fulfillment';

export const dynamic = 'force-dynamic';

async function verifyPaystackSignature(rawBody: string, signature: string | null): Promise<boolean> {
  const secret = process.env.PAYSTACK_SECRET_KEY?.trim();
  if (!secret || !signature) return false;
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-512' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
  const computed = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return computed === signature.trim().toLowerCase();
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-paystack-signature');

    const valid = await verifyPaystackSignature(rawBody, signature);
    if (!valid) {
      return NextResponse.json({ error: 'Invalid Paystack signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || '{}');
    const event = String(payload?.event || '');
    const tx = payload?.data || {};
    const reference = String(tx?.reference || '').trim();

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      await admin
        .from('webhook_logs')
        .insert({
          provider: 'paystack',
          event_type: event || 'unknown',
          reference: reference || null,
          status: String(tx?.status || 'received'),
          payload,
        })
        .then(() => null, () => null);
    }

    if (event === 'charge.success' && reference) {
      const meta = (tx?.metadata && typeof tx.metadata === 'object' ? tx.metadata : {}) as {
        customerName?: string;
        phone?: string;
        bundleId?: string;
        tier?: string;
        agentId?: string;
        agentSlug?: string;
        agentName?: string;
        customUnitPrice?: number | string;
      };

      if (meta.phone && meta.bundleId) {
        const parsedCustomPrice = Number(meta.customUnitPrice);
        await fulfillStoreOrder({
          customerName: String(meta.customerName || '').trim() || undefined,
          agentName: String(meta.agentName || '').trim() || undefined,
          agentId: String(meta.agentId || '').trim() || undefined,
          agentSlug: String(meta.agentSlug || '').trim() || undefined,
          customUnitPrice: Number.isFinite(parsedCustomPrice) && parsedCustomPrice > 0 ? parsedCustomPrice : undefined,
          phone: String(meta.phone).trim(),
          bundleId: String(meta.bundleId).trim(),
          method: 'momo',
          tier: meta.tier === 'agent' ? 'agent' : 'retail',
          reference,
          bypassKillswitchForPaidOrder: true,
        });
      }
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('Paystack webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
