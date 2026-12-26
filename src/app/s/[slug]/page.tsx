import type { Metadata } from 'next';
import Link from 'next/link';
import { BuyPageClient } from '@/components/BuyPageClient';
import { getMergedCatalogBundles } from '@/lib/catalog';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

type Props = {
  params: Promise<{ slug: string }>;
};

async function loadAgentStore(slug: string) {
  if (!isSupabaseAdminConfigured()) return null;
  const clean = slug.toLowerCase().trim();
  if (!clean) return null;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from('agent_stores')
      .select('agent_id, store_slug, store_name, store_logo, support_whatsapp, custom_prices, is_active')
      .eq('store_slug', clean)
      .eq('is_active', true)
      .maybeSingle();
    if (error && /(store_logo|support_whatsapp)/i.test(error.message)) {
      const retry = await admin
        .from('agent_stores')
        .select('agent_id, store_slug, store_name, custom_prices, is_active')
        .eq('store_slug', clean)
        .eq('is_active', true)
        .maybeSingle();
      if (!retry.data) return null;
      const { data: userRes } = await admin.auth.admin.getUserById(String(retry.data.agent_id)).catch(() => ({ data: null }));
      const meta = (userRes?.user?.user_metadata || {}) as Record<string, unknown>;
      return {
        ...retry.data,
        store_logo: typeof meta.store_logo === 'string' ? meta.store_logo : null,
        support_whatsapp: typeof meta.support_whatsapp === 'string' ? meta.support_whatsapp : null,
      };
    }
    if (data && (!data.support_whatsapp || !data.store_logo) && data.agent_id) {
      const { data: userRes } = await admin.auth.admin.getUserById(String(data.agent_id)).catch(() => ({ data: null }));
      const meta = (userRes?.user?.user_metadata || {}) as Record<string, unknown>;
      return {
        ...data,
        store_logo: data.store_logo || (typeof meta.store_logo === 'string' ? meta.store_logo : null),
        support_whatsapp: data.support_whatsapp || (typeof meta.support_whatsapp === 'string' ? meta.support_whatsapp : null),
      };
    }
    return data ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const store = await loadAgentStore(slug);
  if (!store) {
    return {
      title: 'Agent Store Not Found | XpressDataGH',
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${store.store_name} | XpressDataGH Instant Data Store`,
    description: `Buy MTN, Telecel, and AirtelTigo data bundles 24/7 from ${store.store_name} powered by XpressDataGH.`,
  };
}

export default async function AgentSubStorePage({ params }: Props) {
  const { slug } = await params;
  const store = await loadAgentStore(slug);

  if (!store || !store.agent_id) {
    return (
      <div className="min-h-[60svh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-[24px] bg-white border border-slate-200/80 p-8 text-center shadow-sm space-y-4">
          <h1 className="text-xl font-extrabold text-[#071B3A]">Agent Store Not Found</h1>
          <p className="text-sm text-slate-600">
            This store link is not active yet. Visit our main store to buy instant data bundles.
          </p>
          <Link
            href="/store"
            className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#1677FF] text-white text-sm font-bold whitespace-nowrap"
          >
            Go to Main Store
          </Link>
        </div>
      </div>
    );
  }

  const baseBundles = await getMergedCatalogBundles({ includeInactive: false });
  const customPrices =
    store.custom_prices && typeof store.custom_prices === 'object'
      ? (store.custom_prices as Record<string, number>)
      : {};

  const agentBundles = baseBundles.map((b) => {
    const custom = Number(customPrices[b.id]);
    const safeRetail =
      Number.isFinite(custom) && custom > 0
        ? Number(Math.max(b.agentPrice, custom).toFixed(2))
        : b.retailPrice;
    return {
      ...b,
      retailPrice: safeRetail,
      promoPrice: null,
    };
  });

  return (
    <BuyPageClient
      initialBundles={agentBundles}
      agentStore={{
        agentId: String(store.agent_id),
        storeName: String(store.store_name),
        storeSlug: String(store.store_slug),
        storeLogo: store.store_logo ? String(store.store_logo) : null,
        supportWhatsapp: store.support_whatsapp ? String(store.support_whatsapp) : null,
      }}
    />
  );
}
