import { NextResponse } from 'next/server';
import { getRecentOrders } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const pin = request.headers.get('x-admin-pin')?.trim();
  const expectedPin = process.env.ADMIN_CONSOLE_PIN?.trim() || '1234';
  if (pin !== expectedPin) {
    return NextResponse.json({ error: 'Invalid admin PIN.' }, { status: 401 });
  }

  let orders = getRecentOrders(50);

  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (data) {
        orders = data.map((row) => ({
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
    } catch (err) {
      console.error('Admin overview query warning:', err);
    }
  }

  return NextResponse.json({ orders });
}