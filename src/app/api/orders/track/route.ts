import { NextResponse } from 'next/server';
import { findOrders, normalizeGhanaPhone, type DataOrder } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get('phone')?.trim();
    const reference = searchParams.get('reference')?.trim();

    if (!phone && !reference) {
      return NextResponse.json(
        { error: 'Please enter a phone number or reference.' },
        { status: 400 }
      );
    }

    if (isSupabaseAdminConfigured()) {
      try {
        const admin = createAdminClient();
        let query = admin
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20);

        if (reference) {
          query = query.eq('reference', reference.toUpperCase());
        } else if (phone) {
          query = query.eq('phone', normalizeGhanaPhone(phone));
        }

        const { data } = await query;
        if (data && data.length > 0) {
          const mapped: DataOrder[] = data.map((row) => ({
            id: String(row.id),
            reference: String(row.reference),
            phone: String(row.phone),
            network: row.network,
            bundleId: String(row.bundle_id || ''),
            bundleTitle: String(row.bundle_title),
            volumeLabel: String(row.volume_label),
            tier: row.tier === 'agent' ? 'agent' : 'retail',
            unitPrice: Number(row.unit_price),
            gatewayFee: Number(row.gateway_fee),
            totalPaid: Number(row.total_paid),
            method: row.method === 'wallet' ? 'wallet' : 'momo',
            status: row.status,
            batchId: String(row.batch_id || ''),
            portalId: String(row.portal_id || ''),
            position: Number(row.position || 0),
            portal: String(row.portal || 'Group Share API'),
            createdAt: String(row.created_at),
          }));
          return NextResponse.json({ orders: mapped });
        }
      } catch (err) {
        console.error('Supabase track query warning:', err);
      }
    }

    const orders = findOrders({ phone, reference });
    return NextResponse.json({ orders });
  } catch {
    return NextResponse.json(
      { error: 'Failed to track order. Please try again.' },
      { status: 500 }
    );
  }
}