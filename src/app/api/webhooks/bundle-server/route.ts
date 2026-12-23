import { NextResponse } from 'next/server';
import { verifyBundleServerWebhookSignature } from '@/lib/bundle-server';
import { notifyWebhookOrderUpdate } from '@/lib/notifications';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-bundleserver-signature');

    if (
      process.env.BUNDLE_SERVER_WEBHOOK_SECRET &&
      !process.env.BUNDLE_SERVER_WEBHOOK_SECRET.includes('xxxxxxxx') &&
      !verifyBundleServerWebhookSignature(rawBody, signature)
    ) {
      return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }

    const payload = JSON.parse(rawBody || '{}');
    const event = String(payload?.event || '');
    const reference = String(payload?.data?.reference || payload?.reference || '').trim();

    if (!reference) {
      return NextResponse.json({ received: true });
    }

    const mappedStatus =
      event === 'order.delivered'
        ? 'DELIVERED'
        : event === 'order.failed'
          ? 'REFUNDED'
          : null;

    let orderMeta: {
      customerName?: string;
      phone?: string;
      bundleTitle?: string;
      volumeLabel?: string;
      network?: string;
      totalPaid?: number;
      tier?: string;
    } = {
      phone: payload?.data?.recipient_phone ? String(payload.data.recipient_phone) : undefined,
      bundleTitle: payload?.data?.bundle_code ? String(payload.data.bundle_code) : undefined,
    };

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      await admin
        .from('webhook_logs')
        .insert({
          provider: 'bundle_server',
          event_type: event || 'unknown',
          reference,
          status: mappedStatus || 'received',
          payload,
        })
        .then(() => null, () => null);

      if (mappedStatus) {
        const { data: updatedOrder } = await admin
          .from('orders')
          .update({
            status: mappedStatus,
            updated_at: new Date().toISOString(),
          })
          .eq('reference', reference)
          .select('*')
          .maybeSingle();

        if (updatedOrder) {
          orderMeta = {
            phone: String(updatedOrder.phone || orderMeta.phone || '') || undefined,
            bundleTitle: String(updatedOrder.bundle_title || orderMeta.bundleTitle || '') || undefined,
            volumeLabel: String(updatedOrder.volume_label || '') || undefined,
            network: String(updatedOrder.network || '') || undefined,
            totalPaid: typeof updatedOrder.total_paid === 'number' ? updatedOrder.total_paid : Number(updatedOrder.total_paid || 0),
            tier: updatedOrder.tier === 'agent' ? 'Agent Store' : 'Storefront',
          };
        }
      }
    }

    if (mappedStatus) {
      await notifyWebhookOrderUpdate({
        reference,
        event,
        status: mappedStatus,
        ...orderMeta,
      });
    }

    return NextResponse.json({ received: true, event, reference });
  } catch (err) {
    console.error('Bundle Server webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}