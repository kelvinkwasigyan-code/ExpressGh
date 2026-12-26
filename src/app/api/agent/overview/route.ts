import { NextResponse } from 'next/server';
import { getRecentOrders } from '@/lib/store';
import { createAdminClient, createClient, isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/server';
import { notifyWithdrawalEvent } from '@/lib/notifications';
import { getMergedCatalogBundles } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  let orders = getRecentOrders(50).filter((o) => o.tier === 'agent');
  const recordedProfits = new Map<string, number>();
  let currentAgentId: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const sb = await createClient();
      const { data: authData } = await sb.auth.getUser();
      if (authData?.user?.id) currentAgentId = authData.user.id;
    } catch {
      // ignore session lookup failure
    }
  }

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      let query = admin
        .from('orders')
        .select('*')
        .eq('tier', 'agent')
        .order('created_at', { ascending: false })
        .limit(50);

      if (currentAgentId) {
        query = query.eq('agent_id', currentAgentId);
      }

      const { data, error } = await query;
      const rows =
        error && currentAgentId
          ? (
              await admin
                .from('orders')
                .select('*')
                .eq('tier', 'agent')
                .order('created_at', { ascending: false })
                .limit(50)
            ).data
          : data;

      if (rows) {
        orders = rows.map((row) => {
          const id = String(row.id);
          if (row.agent_profit !== null && row.agent_profit !== undefined) {
            recordedProfits.set(id, Number(row.agent_profit || 0));
          }
          return {
            id,
            reference: String(row.reference),
            phone: String(row.phone),
            network: row.network,
            bundleId: String(row.bundle_id || ''),
            bundleTitle: String(row.bundle_title || ''),
            volumeLabel: String(row.volume_label || ''),
            tier: 'agent' as const,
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
          };
        });
      }
    } catch (err) {
      console.error('Agent overview query warning:', err);
    }
  }

  const liveBundles = await getMergedCatalogBundles();
  const agentCostById = new Map<string, number>();
  for (const b of liveBundles) {
    agentCostById.set(b.id, Number(b.agentPrice || 0));
  }

  const activeOrders = orders.filter((o) => String(o.status).toUpperCase() !== 'REFUNDED');
  const totalSales = activeOrders.reduce((sum, o) => sum + o.totalPaid, 0);
  const netProfit = activeOrders.reduce((sum, o) => {
    const locked = recordedProfits.get(o.id);
    if (typeof locked === 'number' && Number.isFinite(locked)) {
      return sum + Math.max(0, locked);
    }
    const cost = agentCostById.get(o.bundleId);
    if (typeof cost !== 'number' || cost <= 0) return sum;
    return sum + Math.max(0, o.unitPrice - cost);
  }, 0);
  const uniqueCustomers = new Set(activeOrders.map((o) => o.phone)).size;

  return NextResponse.json({
    totalSales,
    netProfit,
    minWithdrawal: 30,
    activeCustomers: uniqueCustomers,
    orders,
  });
}

const MIN_WITHDRAWAL_GHS = 30;

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const amount = Number(body?.amount || 0);
  const phone = String(body?.phone || '').trim();
  if (!Number.isFinite(amount) || amount <= 0 || !phone) {
    return NextResponse.json({ error: 'Valid amount and MoMo number are required.' }, { status: 400 });
  }
  if (amount < MIN_WITHDRAWAL_GHS) {
    return NextResponse.json(
      { error: `Minimum withdrawal amount is GHS ${MIN_WITHDRAWAL_GHS.toFixed(2)}.` },
      { status: 400 }
    );
  }
  const reference = `WD-${Date.now().toString().slice(-6)}`;
  let agentEmail: string | null = String(body?.email || '').trim() || null;
  let agentId: string | null = null;

  if (isSupabaseConfigured()) {
    try {
      const sb = await createClient();
      const { data: authData } = await sb.auth.getUser();
      if (authData?.user) {
        agentId = authData.user.id;
        agentEmail = agentEmail || authData.user.email || null;
      }
    } catch {
      // ignore session lookup failure
    }
  }

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      await admin.from('withdrawals').insert({
        agent_id: agentId,
        agent_email: agentEmail,
        momo_number: phone,
        amount,
        status: 'PENDING',
        transfer_reference: reference,
      });
    } catch (err) {
      console.error('Withdrawal insert warning:', err);
    }
  }

  await notifyWithdrawalEvent({
    action: 'REQUESTED',
    momoNumber: phone,
    amount,
    agentEmail,
    reference,
  });

  return NextResponse.json({
    success: true,
    reference,
    message: `Withdrawal ${reference} for GHS ${amount.toFixed(2)} to ${phone} submitted.`,
  });
}