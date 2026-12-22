import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      productId?: string;
      retailPrice?: number;
      agentPrice?: number;
      promoPrice?: number | null;
      isActive?: boolean;
    };

    if (!body.productId) {
      return NextResponse.json({ error: 'productId is required.' }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (typeof body.retailPrice === 'number') updates.retail_price = body.retailPrice;
    if (typeof body.agentPrice === 'number') updates.agent_price = body.agentPrice;
    if (body.promoPrice !== undefined) updates.promo_price = body.promoPrice;
    if (typeof body.isActive === 'boolean') updates.is_active = body.isActive;

    const admin = createAdminClient();
    const { error } = await admin.from('products').update(updates).eq('id', body.productId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'PRODUCT_UPDATED',
      targetType: 'product',
      targetId: body.productId,
      metadata: updates,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Product update failed' },
      { status: 500 }
    );
  }
}
