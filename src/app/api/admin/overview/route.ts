import { NextResponse } from 'next/server';
import { getRecentOrders } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { bsFetchWalletBalance, isBundleServerConfigured } from '@/lib/bundle-server';
import { evaluateStockWalletBalance, getNotificationConfig } from '@/lib/notifications';
import { getMergedCatalogBundles } from '@/lib/catalog';
import { paystackFetchRecentXdgOrders } from '@/lib/paystack';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  if (searchParams.get('unlock') === '1') {
    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'ADMIN_LOGIN',
      targetType: 'session',
      reason: 'Admin console unlocked',
    });
  }

  let orders = getRecentOrders(50);
  let profiles: Record<string, unknown>[] = [];
  let products: Record<string, unknown>[] = [];
  let withdrawals: Record<string, unknown>[] = [];
  let promoCodes: Record<string, unknown>[] = [];
  let auditLogs: Record<string, unknown>[] = [];
  let webhookLogs: Record<string, unknown>[] = [];
  let platformSettings: Record<string, unknown>[] = [];
  let notificationLogs: Record<string, unknown>[] = [];
  let stockWalletBalance: number | null = null;

  if (isBundleServerConfigured()) {
    try {
      const wRes = await bsFetchWalletBalance().catch(() => null);
      if (wRes?.ok && typeof wRes.balance === 'number') {
        stockWalletBalance = wRes.balance;
        await evaluateStockWalletBalance(wRes.balance, { detectDeposit: true });
      }
    } catch {
      // non-blocking
    }
  }

  // Recover paid-but-unrecorded orders straight from Paystack (shown as ON HOLD until dispatched)
  try {
    const psOrders = await paystackFetchRecentXdgOrders(40);
    const known = new Set(orders.map((o) => o.reference.toUpperCase()));
    const missing = psOrders.filter((o) => !known.has(o.reference.toUpperCase()));
    if (missing.length > 0) {
      orders = [...orders, ...missing].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
  } catch {
    // non-blocking
  }

  const [notificationState, catalogBundles] = await Promise.all([
    getNotificationConfig(),
    getMergedCatalogBundles({ includeInactive: true }),
  ]);

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const [ordersRes, profilesRes, productsRes, withdrawalsRes, promosRes, auditRes, webhooksRes, settingsRes, notifLogsRes] =
        await Promise.all([
          admin.from('orders').select('*').order('created_at', { ascending: false }).limit(100),
          admin.from('profiles').select('id, email, full_name, phone, role, wallet_balance, created_at').order('created_at', { ascending: false }).limit(100),
          admin.from('products').select('*').order('sort_order', { ascending: true }),
          admin.from('withdrawals').select('*').order('created_at', { ascending: false }).limit(50),
          admin.from('promo_codes').select('*').order('created_at', { ascending: false }).limit(50),
          admin.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(100),
          admin.from('webhook_logs').select('*').order('created_at', { ascending: false }).limit(50),
          admin.from('platform_settings').select('*'),
          admin.from('notification_logs').select('*').order('created_at', { ascending: false }).limit(50),
        ]);

      if (ordersRes.data) {
        orders = ordersRes.data.map((row) => ({
          id: String(row.id),
          reference: String(row.reference),
          phone: String(row.phone),
          network: row.network,
          bundleId: String(row.bundle_id || ''),
          bundleTitle: String(row.bundle_title || ''),
          volumeLabel: String(row.volume_label || ''),
          tier: row.tier === 'agent' ? 'agent' : 'retail',
          unitPrice: Number(row.unit_price || 0),
          gatewayFee: Number(row.gateway_fee || 0),
          totalPaid: Number(row.total_paid || 0),
          method: row.method === 'wallet' ? 'wallet' : 'momo',
          status: row.status,
          batchId: String(row.batch_id || ''),
          portalId: String(row.portal_id || ''),
          position: Number(row.position || 0),
          portal: String(row.portal || 'Bundle Server'),
          createdAt: String(row.created_at),
        }));
      }
      if (profilesRes.data) profiles = profilesRes.data;
      if (productsRes.data) products = productsRes.data;
      if (withdrawalsRes.data) withdrawals = withdrawalsRes.data;
      if (promosRes.data) promoCodes = promosRes.data;
      if (auditRes.data) auditLogs = auditRes.data;
      if (webhooksRes.data) webhookLogs = webhooksRes.data;
      if (settingsRes.data) platformSettings = settingsRes.data;
      if (notifLogsRes.data) notificationLogs = notifLogsRes.data;
    } catch (err) {
      console.error('Admin overview query warning:', err);
    }
  }

  return NextResponse.json({
    orders,
    profiles,
    products,
    withdrawals,
    promoCodes,
    auditLogs,
    webhookLogs,
    platformSettings,
    notificationState,
    notificationLogs,
    stockWalletBalance,
    catalogBundles,
  });
}
