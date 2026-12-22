import { NextResponse } from 'next/server';
import { BUNDLES, createDataOrder, type DataOrder } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import {
  bsFetchWalletBalance,
  bsPlaceCheckerOrder,
  bsPlaceDataOrder,
  isBundleServerConfigured,
} from '@/lib/bundle-server';
import { evaluateStockWalletBalance, notifyNewOrder } from '@/lib/notifications';

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const customerName = String(body?.customerName || '').trim();
    const customerEmail = String(body?.customerEmail || '').trim();
    const phone = String(body?.phone || '').trim();
    const bundleId = String(body?.bundleId || '').trim();
    const method = body?.method === 'wallet' ? 'wallet' : 'momo';
    const tier = body?.tier === 'agent' ? 'agent' : 'retail';
    const useStockApiWallet = method === 'wallet' && (tier === 'agent' || isBundleServerConfigured());

    const result = createDataOrder({
      customerName,
      phone,
      bundleId,
      method,
      tier,
      useStockApiWallet,
    });
    if (result.error || !result.order) {
      return NextResponse.json(
        { error: result.error, walletBalance: result.walletBalance },
        { status: 400 }
      );
    }

    const order: DataOrder = result.order;
    const bundle = BUNDLES.find((b) => b.id === bundleId);

    if (isBundleServerConfigured() && bundle) {
      try {
        if (
          (bundle.category === 'non_expiry_data' || bundle.category === '90_day_data') &&
          (order.network === 'YELLO' ||
            order.network === 'TELECEL' ||
            order.network === 'AIRTELTIGO')
        ) {
          const res = await bsPlaceDataOrder({
            network: order.network,
            bundleCode: bundle.bundleCode,
            recipientPhone: order.phone,
            reference: order.reference,
          });

          if (!res.ok) {
            order.status =
              res.status === 400 || res.status === 422 ? 'REFUNDED' : 'ON HOLD';
          } else {
            const remoteStatus = String(
              res.data?.data?.status || res.data?.status || ''
            ).toUpperCase();
            if (remoteStatus === 'DELIVERED' || remoteStatus === 'COMPLETED') {
              order.status = 'DELIVERED';
            }
          }
        } else if (bundle.category === 'result_checker') {
          const checkerType = bundle.bundleCode === 'BECE' ? 'BECE' : 'WAEC';
          const res = await bsPlaceCheckerOrder({
            checkerType,
            recipientPhone: order.phone,
            reference: order.reference,
          });

          if (!res.ok) {
            order.status =
              res.status === 400 || res.status === 422 ? 'REFUNDED' : 'ON HOLD';
          } else {
            const remoteStatus = String(
              res.data?.data?.status || res.data?.status || ''
            ).toUpperCase();
            if (remoteStatus === 'DELIVERED' || remoteStatus === 'COMPLETED') {
              order.status = 'DELIVERED';
            }
          }
        }
      } catch (err) {
        console.error('Bundle Server dispatch warning:', err);
        order.status = 'ON HOLD';
      }
    }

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

    const agentName = String(body?.agentName || customerName || '').trim();
    await Promise.allSettled([
      notifyNewOrder({
        order,
        agentName: tier === 'agent' ? agentName || undefined : undefined,
        customerEmail: customerEmail || undefined,
      }),
      (async () => {
        if (isBundleServerConfigured()) {
          const wRes = await bsFetchWalletBalance().catch(() => null);
          if (wRes?.ok && typeof wRes.balance === 'number') {
            await evaluateStockWalletBalance(wRes.balance);
            return;
          }
        }
        if (typeof result.walletBalance === 'number') {
          await evaluateStockWalletBalance(result.walletBalance);
        }
      })(),
    ]);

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