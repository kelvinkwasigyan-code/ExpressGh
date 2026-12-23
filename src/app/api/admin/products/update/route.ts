import { NextResponse } from 'next/server';
import { BUNDLES } from '@/lib/store';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { setMemoryCatalogOverrides, type CatalogOverride } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

interface ProductUpdateInput {
  productId: string;
  retailPrice?: number;
  agentPrice?: number;
  promoPrice?: number | null;
  isActive?: boolean;
}

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as ProductUpdateInput & {
      items?: ProductUpdateInput[];
    };

    const list: ProductUpdateInput[] = Array.isArray(body.items)
      ? body.items
      : body.productId
        ? [body]
        : [];

    if (list.length === 0) {
      return NextResponse.json({ error: 'productId or items[] is required.' }, { status: 400 });
    }

    const memoryPatch: Record<string, CatalogOverride> = {};
    const upsertRows: Record<string, unknown>[] = [];

    for (const item of list) {
      const base = BUNDLES.find((b) => b.id === item.productId);
      if (!base) continue;

      const retailPrice =
        typeof item.retailPrice === 'number' && item.retailPrice > 0
          ? Number(item.retailPrice.toFixed(2))
          : base.retailPrice;
      const agentPrice =
        typeof item.agentPrice === 'number' && item.agentPrice > 0
          ? Number(item.agentPrice.toFixed(2))
          : base.agentPrice;
      const promoPrice = item.promoPrice !== undefined ? item.promoPrice : null;
      const isActive = item.isActive !== false;

      memoryPatch[base.id] = {
        retailPrice,
        agentPrice,
        promoPrice,
        isActive,
      };

      upsertRows.push({
        id: base.id,
        network: base.network,
        network_label: base.networkLabel,
        category: base.category,
        volume_label: base.volumeLabel,
        title: base.title,
        validity: base.validity,
        retail_price: retailPrice,
        agent_price: agentPrice,
        promo_price: promoPrice,
        requires_smartcard: Boolean(base.requiresSmartcard),
        is_active: isActive,
        sort_order: BUNDLES.indexOf(base) * 10 + 10,
      });
    }

    setMemoryCatalogOverrides(memoryPatch);

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      const { error: prodErr } = await admin
        .from('products')
        .upsert(upsertRows, { onConflict: 'id' });

      const { data: existingSetting } = await admin
        .from('platform_settings')
        .select('value')
        .eq('key', 'catalog_pricing')
        .single();
      const prevOverrides =
        (existingSetting?.value as { overrides?: Record<string, CatalogOverride> } | null)?.overrides || {};

      const { error: setErr } = await admin.from('platform_settings').upsert({
        key: 'catalog_pricing',
        value: {
          overrides: {
            ...prevOverrides,
            ...memoryPatch,
          },
        },
        updated_at: new Date().toISOString(),
      });

      if (prodErr && setErr) {
        return NextResponse.json({ error: prodErr.message }, { status: 500 });
      }
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'PRODUCT_UPDATED',
      targetType: 'product',
      targetId: list.length === 1 ? list[0].productId : `batch(${list.length})`,
      metadata: { count: list.length },
    });

    return NextResponse.json({ ok: true, updatedCount: upsertRows.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Product update failed' },
      { status: 500 }
    );
  }
}
