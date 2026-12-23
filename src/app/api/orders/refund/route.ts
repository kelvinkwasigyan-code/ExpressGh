import { NextResponse } from 'next/server';
import { requestOrderRefund } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { notifyOrderRefundOrFailure } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const reference = String(body?.reference || '').trim();
    if (!reference) {
      return NextResponse.json({ error: 'Order reference is required.' }, { status: 400 });
    }

    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createAdminClient();
        const { data: existing } = await admin
          .from('orders')
          .select('*')
          .eq('reference', reference.toUpperCase())
          .single();

        if (existing) {
          if (existing.status === 'DELIVERED') {
            return NextResponse.json({ error: 'Delivered orders cannot be refunded.' }, { status: 400 });
          }
          if (existing.status === 'REFUNDED') {
            return NextResponse.json({ error: 'This order has already been refunded.' }, { status: 400 });
          }
          const { data: updated } = await admin
            .from('orders')
            .update({ status: 'REFUNDED', updated_at: new Date().toISOString() })
            .eq('id', existing.id)
            .select()
            .single();

          if (updated) {
            await notifyOrderRefundOrFailure({
              reference: String(updated.reference),
              phone: String(updated.phone || ''),
              bundleTitle: String(updated.bundle_title || ''),
              amount: Number(updated.total_paid || 0),
              status: 'REFUNDED',
              reason: 'Customer refund request',
            });
            return NextResponse.json({
              success: true,
              order: {
                id: String(updated.id),
                reference: String(updated.reference),
                phone: String(updated.phone),
                network: updated.network,
                bundleId: String(updated.bundle_id || ''),
                bundleTitle: String(updated.bundle_title),
                volumeLabel: String(updated.volume_label),
                tier: updated.tier === 'agent' ? 'agent' : 'retail',
                unitPrice: Number(updated.unit_price),
                gatewayFee: Number(updated.gateway_fee),
                totalPaid: Number(updated.total_paid),
                method: updated.method === 'wallet' ? 'wallet' : 'momo',
                status: updated.status,
                batchId: String(updated.batch_id || ''),
                portalId: String(updated.portal_id || ''),
                position: Number(updated.position || 0),
                portal: String(updated.portal || 'Group Share API'),
                createdAt: String(updated.created_at),
              },
            });
          }
        }
      } catch (err) {
        console.error('Supabase refund warning:', err);
      }
    }

    const result = requestOrderRefund(reference);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    if (result.order) {
      await notifyOrderRefundOrFailure({
        reference: result.order.reference,
        phone: result.order.phone,
        bundleTitle: result.order.bundleTitle,
        amount: result.order.totalPaid,
        status: 'REFUNDED',
        reason: 'Customer refund request',
      });
    }

    return NextResponse.json({ success: true, order: result.order });
  } catch {
    return NextResponse.json(
      { error: 'Could not submit your refund request. Please try again.' },
      { status: 500 }
    );
  }
}