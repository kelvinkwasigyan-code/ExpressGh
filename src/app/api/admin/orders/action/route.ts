import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { notifyOrderRefundOrFailure } from '@/lib/notifications';
import { BUNDLES } from '@/lib/store';
import { bsPlaceCheckerOrder, bsPlaceDataOrder, isBundleServerConfigured } from '@/lib/bundle-server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      orderId?: string;
      action?: 'mark_delivered' | 'mark_on_hold' | 'retry' | 'refund_wallet';
      reason?: string;
    };

    if (!body.orderId || !body.action) {
      return NextResponse.json({ error: 'orderId and action are required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: order, error: fetchErr } = await admin
      .from('orders')
      .select('*')
      .eq('id', body.orderId)
      .single();

    if (fetchErr || !order) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    if (body.action === 'refund_wallet') {
      if (order.status === 'REFUNDED') {
        return NextResponse.json({ ok: true, message: 'Order already refunded (idempotent).' });
      }

      const { error: updErr } = await admin
        .from('orders')
        .update({ status: 'REFUNDED', updated_at: new Date().toISOString() })
        .eq('id', order.id)
        .neq('status', 'REFUNDED');

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 500 });
      }

      if (order.user_id) {
        const { data: prof } = await admin
          .from('profiles')
          .select('wallet_balance')
          .eq('id', order.user_id)
          .single();

        const currentBal = Number(prof?.wallet_balance || 0);
        const refundAmt = Number(order.total_paid || 0);
        await admin
          .from('profiles')
          .update({ wallet_balance: Number((currentBal + refundAmt).toFixed(2)), updated_at: new Date().toISOString() })
          .eq('id', order.user_id);
      }

      await Promise.allSettled([
        logAdminAudit({
          actorId: auth.actorId,
          actorEmail: auth.actorEmail,
          action: 'ORDER_REFUNDED',
          targetType: 'order',
          targetId: String(order.reference),
          reason: body.reason || 'Admin wallet refund',
          metadata: { amount: order.total_paid },
        }),
        notifyOrderRefundOrFailure({
          reference: String(order.reference),
          phone: String(order.phone || ''),
          bundleTitle: String(order.bundle_title || ''),
          amount: Number(order.total_paid || 0),
          status: 'REFUNDED',
          reason: body.reason || 'Admin wallet refund',
        }),
      ]);

      return NextResponse.json({ ok: true, status: 'REFUNDED' });
    }

    let nextStatus =
      body.action === 'mark_delivered'
        ? 'DELIVERED'
        : body.action === 'mark_on_hold'
        ? 'ON HOLD'
        : 'PROCESSING';

    if (body.action === 'retry' && isBundleServerConfigured()) {
      const bundle = BUNDLES.find((b) => b.id === String(order.bundle_id || ''));
      const retryRef = `${String(order.reference)}-R${Date.now().toString().slice(-4)}`;
      if (
        bundle &&
        (bundle.category === 'non_expiry_data' || bundle.category === '90_day_data') &&
        (order.network === 'YELLO' || order.network === 'TELECEL' || order.network === 'AIRTELTIGO')
      ) {
        const bsRes = await bsPlaceDataOrder({
          network: order.network,
          bundleCode: bundle.bundleCode,
          recipientPhone: String(order.phone),
          reference: retryRef,
        });
        if (!bsRes.ok) {
          return NextResponse.json(
            { error: bsRes.data?.message || `Bundle Server rejected retry (${bsRes.status})` },
            { status: 400 }
          );
        }
        const remoteStatus = String(bsRes.data?.data?.status || bsRes.data?.status || '').toUpperCase();
        nextStatus = remoteStatus === 'DELIVERED' || remoteStatus === 'COMPLETED' ? 'DELIVERED' : 'PROCESSING';
      } else if (bundle && bundle.category === 'result_checker') {
        const checkerType = bundle.bundleCode === 'BECE' ? 'BECE' : 'WAEC';
        const bsRes = await bsPlaceCheckerOrder({
          checkerType,
          recipientPhone: String(order.phone),
          reference: retryRef,
        });
        if (!bsRes.ok) {
          return NextResponse.json(
            { error: bsRes.data?.message || `Bundle Server rejected retry (${bsRes.status})` },
            { status: 400 }
          );
        }
        const remoteStatus = String(bsRes.data?.data?.status || bsRes.data?.status || '').toUpperCase();
        nextStatus = remoteStatus === 'DELIVERED' || remoteStatus === 'COMPLETED' ? 'DELIVERED' : 'PROCESSING';
      }
    }

    const { error: statusErr } = await admin
      .from('orders')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('id', order.id);

    if (statusErr) {
      return NextResponse.json({ error: statusErr.message }, { status: 500 });
    }

    await Promise.allSettled([
      logAdminAudit({
        actorId: auth.actorId,
        actorEmail: auth.actorEmail,
        action: `ORDER_${body.action.toUpperCase()}`,
        targetType: 'order',
        targetId: String(order.reference),
        reason: body.reason || `Status set to ${nextStatus}`,
      }),
      nextStatus === 'ON HOLD'
        ? notifyOrderRefundOrFailure({
            reference: String(order.reference),
            phone: String(order.phone || ''),
            bundleTitle: String(order.bundle_title || ''),
            amount: Number(order.total_paid || 0),
            status: 'ON HOLD',
            reason: body.reason || 'Order marked ON HOLD by admin',
          })
        : Promise.resolve(),
    ]);

    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Order action failed' },
      { status: 500 }
    );
  }
}
