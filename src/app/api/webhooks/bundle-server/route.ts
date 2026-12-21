import { NextResponse } from 'next/server';
import { verifyBundleServerWebhookSignature } from '@/lib/bundle-server';
import { sendAdminWebhookStatusAlert } from '@/lib/resend';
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

    if (mappedStatus && isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      await admin
        .from('orders')
        .update({
          status: mappedStatus,
          updated_at: new Date().toISOString(),
        })
        .eq('reference', reference);
    }

    if (mappedStatus) {
      await sendAdminWebhookStatusAlert({
        reference,
        event,
        status: mappedStatus,
      }).catch((err) => console.error('Resend webhook alert warning:', err));
    }

    return NextResponse.json({ received: true, event, reference });
  } catch (err) {
    console.error('Bundle Server webhook error:', err);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}