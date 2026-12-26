import { BUNDLES, createDataOrder, getRecentOrders, type DataOrder } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import {
  bsFetchWalletBalance,
  bsPlaceCheckerOrder,
  bsPlaceDataOrder,
  isBundleServerConfigured,
} from '@/lib/bundle-server';
import { evaluateStockWalletBalance, notifyNewOrder } from '@/lib/notifications';
import { getMergedCatalogBundles } from '@/lib/catalog';

export interface FulfillOrderInput {
  customerName?: string;
  customerEmail?: string;
  agentName?: string;
  agentId?: string;
  agentSlug?: string;
  customUnitPrice?: number;
  phone: string;
  bundleId: string;
  method: 'wallet' | 'momo';
  tier: 'retail' | 'agent';
  reference?: string;
  bypassKillswitchForPaidOrder?: boolean;
}

export async function fulfillStoreOrder(input: FulfillOrderInput): Promise<{
  ok: boolean;
  alreadyExists?: boolean;
  order?: DataOrder;
  walletBalance?: number;
  error?: string;
  statusCode?: number;
}> {
  const cleanRef = String(input.reference || '').trim();

  // 1. Idempotency check (Supabase first, then in-memory store)
  if (cleanRef) {
    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createAdminClient();
        const { data: existing } = await admin
          .from('orders')
          .select('*')
          .eq('reference', cleanRef)
          .maybeSingle();

        if (existing) {
          return {
            ok: true,
            alreadyExists: true,
            order: {
              id: String(existing.id),
              reference: String(existing.reference),
              phone: String(existing.phone),
              network: existing.network,
              bundleId: String(existing.bundle_id || input.bundleId),
              bundleTitle: String(existing.bundle_title || ''),
              volumeLabel: String(existing.volume_label || ''),
              tier: existing.tier === 'agent' ? 'agent' : 'retail',
              unitPrice: Number(existing.unit_price || 0),
              gatewayFee: Number(existing.gateway_fee || 0),
              totalPaid: Number(existing.total_paid || 0),
              method: existing.method === 'wallet' ? 'wallet' : 'momo',
              status: existing.status,
              batchId: String(existing.batch_id || ''),
              portalId: String(existing.portal_id || ''),
              position: Number(existing.position || 0),
              portal: String(existing.portal || 'Bundle Server'),
              createdAt: String(existing.created_at),
            },
          };
        }
      } catch (err) {
        console.error('Order idempotency lookup warning:', err);
      }
    }

    const memExisting = getRecentOrders(100).find(
      (o) => o.reference.toUpperCase() === cleanRef.toUpperCase()
    );
    if (memExisting) {
      return { ok: true, alreadyExists: true, order: memExisting };
    }
  }

  // 2. Resolve live catalog bundle & check killswitch
  const liveCatalog = await getMergedCatalogBundles({ includeInactive: false });
  const liveBundle =
    liveCatalog.find((b) => b.id === input.bundleId) ??
    (input.bypassKillswitchForPaidOrder
      ? BUNDLES.find((b) => b.id === input.bundleId)
      : undefined);

  if (!liveBundle || (!input.bypassKillswitchForPaidOrder && liveBundle.outOfStock)) {
    const label = liveBundle?.restockLabel || 'Now Restocking...';
    return {
      ok: false,
      error: `${liveBundle?.title || 'Selected service'} is temporarily paused (${label}).`,
      statusCode: 400,
    };
  }

  const useStockApiWallet =
    input.method === 'wallet' && (input.tier === 'agent' || isBundleServerConfigured());

  const result = createDataOrder({
    customerName: input.customerName,
    phone: input.phone,
    bundleId: input.bundleId,
    method: input.method,
    tier: input.tier,
    useStockApiWallet,
    bundleOverride: liveBundle,
    customReference: cleanRef || undefined,
    customUnitPrice: input.customUnitPrice,
  });

  if (result.error || !result.order) {
    return {
      ok: false,
      error: result.error || 'Invalid order details.',
      walletBalance: result.walletBalance,
      statusCode: 400,
    };
  }

  const order: DataOrder = result.order;

  // 3. Dispatch to Bundle Server
  if (isBundleServerConfigured()) {
    try {
      if (
        (liveBundle.category === 'non_expiry_data' || liveBundle.category === '90_day_data') &&
        (order.network === 'YELLO' ||
          order.network === 'TELECEL' ||
          order.network === 'AIRTELTIGO')
      ) {
        const res = await bsPlaceDataOrder({
          network: order.network,
          bundleCode: liveBundle.bundleCode,
          recipientPhone: order.phone,
          reference: order.reference,
        });

        if (!res.ok) {
          console.error('Bundle Server data dispatch error:', res.status, res.data);
          // Never mark a paid MoMo/Paystack order as REFUNDED automatically; hold for admin retry!
          order.status =
            input.method === 'momo'
              ? 'ON HOLD'
              : res.status === 400 || res.status === 422
                ? 'REFUNDED'
                : 'ON HOLD';
        } else {
          const remoteStatus = String(
            res.data?.data?.status || res.data?.status || ''
          ).toUpperCase();
          if (remoteStatus === 'DELIVERED' || remoteStatus === 'COMPLETED') {
            order.status = 'DELIVERED';
          }
        }
      } else if (liveBundle.category === 'result_checker') {
        const checkerType = liveBundle.bundleCode === 'BECE' ? 'BECE' : 'WAEC';
        const res = await bsPlaceCheckerOrder({
          checkerType,
          recipientPhone: order.phone,
          reference: order.reference,
        });

        if (!res.ok) {
          console.error('Bundle Server checker dispatch error:', res.status, res.data);
          order.status = input.method === 'momo' ? 'ON HOLD' : 'ON HOLD';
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
      console.error('Bundle Server dispatch exception:', err);
      order.status = 'ON HOLD';
    }
  }

  // 4. Persist to Supabase `orders` (ensuring `products` row exists first so FK never fails!)
  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      await admin
        .from('products')
        .upsert(
          {
            id: liveBundle.id,
            network: liveBundle.network,
            network_label: liveBundle.networkLabel,
            category: liveBundle.category,
            volume_label: liveBundle.volumeLabel,
            title: liveBundle.title,
            validity: liveBundle.validity,
            retail_price: liveBundle.retailPrice,
            agent_price: liveBundle.agentPrice,
            promo_price: liveBundle.promoPrice,
            requires_smartcard: Boolean(liveBundle.requiresSmartcard),
            is_active: true,
          },
          { onConflict: 'id', ignoreDuplicates: true }
        );

      const agentCost =
        order.tier === 'agent' ? Number(liveBundle.agentPrice || 0) : null;
      const agentProfit =
        order.tier === 'agent' && agentCost !== null
          ? Number(Math.max(0, order.unitPrice - agentCost).toFixed(2))
          : null;

      const orderRow = {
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
        ...(input.agentId ? { agent_id: input.agentId } : {}),
        ...(input.agentSlug ? { agent_slug: input.agentSlug } : {}),
        ...(agentCost !== null ? { agent_cost: agentCost, agent_profit: agentProfit } : {}),
      };

      const { error: insErr } = await admin.from('orders').insert(orderRow);
      if (insErr) {
        console.error('Orders insert warning (retrying fallback):', insErr.message);
        if (insErr.code !== '23505') {
          const { agent_id: _a, agent_slug: _s, agent_cost: _c, agent_profit: _p, ...baseRow } =
            orderRow as Record<string, unknown>;
          await admin.from('orders').insert({ ...baseRow, bundle_id: null });
        }
      }
    } catch (err) {
      console.error('Supabase order insert warning:', err);
    }
  }

  // 5. Non-blocking notifications (Resend + Telegram + Low-balance check)
  await Promise.allSettled([
    notifyNewOrder({
      order,
      agentName:
        input.tier === 'agent'
          ? (input.agentName || input.customerName || '').trim() || undefined
          : undefined,
      customerEmail: input.customerEmail?.trim() || undefined,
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

  return {
    ok: true,
    order,
    walletBalance: result.walletBalance,
  };
}
