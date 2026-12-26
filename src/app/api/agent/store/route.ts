import { NextResponse } from 'next/server';
import { createAdminClient, createClient, isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/server';
import { getMergedCatalogBundles } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

const RESERVED_SLUGS = new Set([
  'www',
  'api',
  'admin',
  'dagodzoisxpressdataghadmin',
  'store',
  'agent',
  'agents',
  'buy',
  'mail',
  'app',
  's',
  'privacy',
  'terms',
]);

function normalizeSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export async function GET() {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return NextResponse.json({ store: null });
  }
  try {
    const sb = await createClient();
    const { data: authData } = await sb.auth.getUser();
    const user = authData?.user;
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: existingStore, error: selErr } = await admin
      .from('agent_stores')
      .select('id, agent_id, agent_email, store_slug, store_name, store_logo, support_whatsapp, momo_payout, custom_prices, is_active, updated_at')
      .eq('agent_id', user.id)
      .maybeSingle();

    if (selErr) {
      const { data: fallbackStore } = await admin
        .from('agent_stores')
        .select('id, agent_id, agent_email, store_slug, store_name, momo_payout, custom_prices, is_active, updated_at')
        .eq('agent_id', user.id)
        .maybeSingle();
      if (fallbackStore) return NextResponse.json({ store: fallbackStore });
    } else if (existingStore) {
      return NextResponse.json({ store: existingStore });
    }

    // Auto-provision default store row so the agent's link works immediately
    const meta = (user.user_metadata || {}) as Record<string, unknown>;
    const defaultName =
      String(meta.store_name || meta.full_name || user.email?.split('@')[0] || 'Agent Store').trim().slice(0, 80) ||
      'Agent Store';
    let candidateSlug = normalizeSlug(defaultName);
    if (!candidateSlug || candidateSlug.length < 3 || RESERVED_SLUGS.has(candidateSlug)) {
      candidateSlug = `agent-${user.id.slice(0, 6)}`;
    }
    const { data: taken } = await admin
      .from('agent_stores')
      .select('agent_id')
      .eq('store_slug', candidateSlug)
      .maybeSingle();
    if (taken && taken.agent_id !== user.id) {
      candidateSlug = `${candidateSlug.slice(0, 40)}-${user.id.slice(0, 6)}`;
    }

    const { data: created } = await admin
      .from('agent_stores')
      .upsert(
        {
          agent_id: user.id,
          agent_email: user.email || null,
          store_slug: candidateSlug,
          store_name: defaultName,
          momo_payout: meta.momo_payout ? String(meta.momo_payout).trim().slice(0, 20) : null,
          support_whatsapp: meta.support_whatsapp ? String(meta.support_whatsapp).trim().slice(0, 20) : null,
          custom_prices: {},
          is_active: true,
        },
        { onConflict: 'agent_id' }
      )
      .select('id, agent_id, agent_email, store_slug, store_name, store_logo, support_whatsapp, momo_payout, custom_prices, is_active, updated_at')
      .maybeSingle();

    return NextResponse.json({ store: created ?? null });
  } catch (err) {
    console.error('GET /api/agent/store error:', err);
    return NextResponse.json({ error: 'Failed to load store settings' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase is not configured' }, { status: 503 });
  }
  try {
    const sb = await createClient();
    const { data: authData } = await sb.auth.getUser();
    const user = authData?.user;
    if (!user) {
      return NextResponse.json({ error: 'Please sign in to save your store.' }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const storeName = String(body?.storeName || '').trim().slice(0, 80);
    const rawSlug = String(body?.storeSlug || storeName || user.email?.split('@')[0] || 'agent');
    const storeSlug = normalizeSlug(rawSlug);
    const momoPayout = String(body?.momoPayout || '').trim().slice(0, 20);
    const supportWhatsapp = String(body?.supportWhatsapp || '').trim().slice(0, 20);
    const storeLogo =
      typeof body?.storeLogo === 'string' && body.storeLogo.trim().length > 0
        ? body.storeLogo.trim().slice(0, 400000)
        : null;
    const rawPrices = (body?.customPrices && typeof body.customPrices === 'object'
      ? body.customPrices
      : {}) as Record<string, unknown>;

    if (!storeName) {
      return NextResponse.json({ error: 'Store name is required.' }, { status: 400 });
    }
    if (!storeSlug || storeSlug.length < 3) {
      return NextResponse.json(
        { error: 'Store subdomain/slug must be at least 3 letters or numbers.' },
        { status: 400 }
      );
    }
    if (RESERVED_SLUGS.has(storeSlug)) {
      return NextResponse.json(
        { error: `"${storeSlug}" is reserved. Please choose another store link name.` },
        { status: 400 }
      );
    }

    // Clamp every custom price to >= live agentPrice so an agent can never sell at a loss
    const liveBundles = await getMergedCatalogBundles({ includeInactive: true });
    const sanitizedPrices: Record<string, number> = {};
    for (const bundle of liveBundles) {
      const candidate = Number(rawPrices[bundle.id]);
      if (Number.isFinite(candidate) && candidate > 0) {
        sanitizedPrices[bundle.id] = Number(Math.max(bundle.agentPrice, candidate).toFixed(2));
      }
    }

    const admin = createAdminClient();
    // Check if slug is already taken by a different agent
    const { data: slugOwner } = await admin
      .from('agent_stores')
      .select('agent_id')
      .eq('store_slug', storeSlug)
      .maybeSingle();

    if (slugOwner && slugOwner.agent_id !== user.id) {
      return NextResponse.json(
        { error: `The store link "${storeSlug}" is already taken by another agent.` },
        { status: 409 }
      );
    }

    const upsertPayload = {
      agent_id: user.id,
      agent_email: user.email || null,
      store_slug: storeSlug,
      store_name: storeName,
      momo_payout: momoPayout || null,
      custom_prices: sanitizedPrices,
      is_active: true,
      updated_at: new Date().toISOString(),
    };

    let { data: saved, error } = await admin
      .from('agent_stores')
      .upsert(
        {
          ...upsertPayload,
          store_logo: storeLogo,
          support_whatsapp: supportWhatsapp || null,
        },
        { onConflict: 'agent_id' }
      )
      .select('id, agent_id, agent_email, store_slug, store_name, store_logo, support_whatsapp, momo_payout, custom_prices, is_active, updated_at')
      .single();

    if (error && /(store_logo|support_whatsapp)/i.test(error.message)) {
      const retry = await admin
        .from('agent_stores')
        .upsert(upsertPayload, { onConflict: 'agent_id' })
        .select('id, agent_id, agent_email, store_slug, store_name, momo_payout, custom_prices, is_active, updated_at')
        .single();
      saved = retry.data ? { ...retry.data, store_logo: null, support_whatsapp: null } : null;
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (supportWhatsapp || storeLogo !== undefined) {
      await admin.auth.admin
        .updateUserById(user.id, {
          user_metadata: {
            ...(user.user_metadata || {}),
            ...(supportWhatsapp ? { support_whatsapp: supportWhatsapp } : {}),
            ...(storeLogo && storeLogo.length <= 120000 ? { store_logo: storeLogo } : storeLogo === null ? { store_logo: null } : {}),
            store_name: storeName,
          },
        })
        .catch(() => null);
    }

    return NextResponse.json({ success: true, store: saved });
  } catch (err) {
    console.error('POST /api/agent/store error:', err);
    return NextResponse.json({ error: 'Failed to save agent store' }, { status: 500 });
  }
}
