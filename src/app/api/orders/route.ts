import { NextResponse } from 'next/server';
import { createDataOrder, type DataOrder } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const customerName = String(body?.customerName || '').trim();
    const phone = String(body?.phone || '').trim();
    const bundleId = String(body?.bundleId || '').trim();
    const method = body?.method === 'wallet' ? 'wallet' : 'momo';
    const tier = body?.tier === 'agent' ? 'agent' : 'retail';

    const result = createDataOrder({ customerName, phone, bundleId, method, tier });
    if (result.error || !result.order) {
      return NextResponse.json(
        { error: result.error, walletBalance: result.walletBalance },
        { status: 400 }
      );
    }

    const order: DataOrder = result.order;

    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createAdminClient();
        await admin.from('orders').insert({
          reference: order.reference,
          phone: order.phone,
          network: order.network,
          bundle_id: order.bundleId,
          bundle_title: order.bundleTitle,
          volume_label: order.volumeLabel,
          tier: order.tier,
          unit_price: order.unitPrice,
          gateway_fee: order.gatewayFee,
          total_paid: order.totalPaid,
          method: order.method,
          status: order.status,
          batch_id: order.batchId,
          portal_id: order.portalId,
          position: order.position,
          portal: order.portal,
        });
      } catch (err) {
        console.error('Supabase order insert warning:', err);
      }
    }

    return NextResponse.json({
      success: true,
      order,
      walletBalance: result.walletBalance,
    });
  } catch {
    return NextResponse.json(
      { error: 'Could not process your order. Please try again.' },
      { status: 500 }
    );
  }
}