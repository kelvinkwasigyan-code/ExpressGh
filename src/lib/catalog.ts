import { BUNDLES, type DataBundle } from '@/lib/store';
import {
  createAdminClient,
  createClient,
  isSupabaseAdminConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase/server';

export interface CatalogOverride {
  retailPrice: number;
  agentPrice: number;
  promoPrice?: number | null;
  isActive?: boolean;
}

export interface ServiceKillswitches {
  all_services: boolean;
  mtn_data: boolean;
  telecel_data: boolean;
  at_data: boolean;
  mashup: boolean;
  airtime: boolean;
  result_checker: boolean;
  tv_subscription: boolean;
  restockLabel: string;
}

export const DEFAULT_SERVICE_KILLSWITCHES: ServiceKillswitches = {
  all_services: false,
  mtn_data: false,
  telecel_data: false,
  at_data: false,
  mashup: false,
  airtime: false,
  result_checker: false,
  tv_subscription: true,
  restockLabel: 'Now Restocking...',
};

const globalForCatalog = globalThis as unknown as {
  __expressDataCatalogOverrides?: Record<string, CatalogOverride>;
  __expressDataKillswitches?: ServiceKillswitches;
};

export function setMemoryCatalogOverrides(overrides: Record<string, CatalogOverride>) {
  globalForCatalog.__expressDataCatalogOverrides = {
    ...(globalForCatalog.__expressDataCatalogOverrides || {}),
    ...overrides,
  };
}

export function setMemoryServiceKillswitches(ks: Partial<ServiceKillswitches>) {
  globalForCatalog.__expressDataKillswitches = {
    ...(globalForCatalog.__expressDataKillswitches || DEFAULT_SERVICE_KILLSWITCHES),
    ...ks,
  };
}

function isBundleLockedByKillswitch(base: DataBundle, ks: ServiceKillswitches): boolean {
  if (ks.all_services) return true;
  const isData = base.category === 'non_expiry_data' || base.category === '90_day_data';
  if (isData && base.network === 'YELLO' && ks.mtn_data) return true;
  if (isData && base.network === 'TELECEL' && ks.telecel_data) return true;
  if (isData && base.network === 'AIRTELTIGO' && ks.at_data) return true;
  if (base.category === 'mashup' && ks.mashup) return true;
  if (base.category === 'airtime' && ks.airtime) return true;
  if (base.category === 'result_checker' && ks.result_checker) return true;
  if (base.category === 'tv_subscription') return Boolean(ks.tv_subscription);
  return Boolean(base.outOfStock);
}

export async function getMergedCatalogBundles(options?: {
  includeInactive?: boolean;
}): Promise<Array<DataBundle & { isActive: boolean }>> {
  const overrideMap: Record<string, CatalogOverride> = {
    ...(globalForCatalog.__expressDataCatalogOverrides || {}),
  };
  let killswitches: ServiceKillswitches = {
    ...DEFAULT_SERVICE_KILLSWITCHES,
    ...(globalForCatalog.__expressDataKillswitches || {}),
  };

  try {
    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      const [productsRes, settingsRes] = await Promise.all([
        admin.from('products').select('id, retail_price, agent_price, promo_price, is_active'),
        admin
          .from('platform_settings')
          .select('key, value')
          .in('key', ['catalog_pricing', 'service_killswitches']),
      ]);

      if (Array.isArray(productsRes.data)) {
        for (const row of productsRes.data) {
          const id = String(row.id || '');
          if (!id) continue;
          overrideMap[id] = {
            retailPrice: Number(row.retail_price ?? 0),
            agentPrice: Number(row.agent_price ?? 0),
            promoPrice:
              row.promo_price !== null && row.promo_price !== undefined
                ? Number(row.promo_price)
                : null,
            isActive: row.is_active !== false,
          };
        }
      }

      if (Array.isArray(settingsRes.data)) {
        for (const sRow of settingsRes.data) {
          if (sRow.key === 'catalog_pricing') {
            const settingsMap = (sRow.value as { overrides?: Record<string, CatalogOverride> } | null)
              ?.overrides;
            if (settingsMap && typeof settingsMap === 'object') {
              for (const [id, val] of Object.entries(settingsMap)) {
                if (!val || typeof val !== 'object') continue;
                overrideMap[id] = {
                  retailPrice: Number(val.retailPrice ?? overrideMap[id]?.retailPrice ?? 0),
                  agentPrice: Number(val.agentPrice ?? overrideMap[id]?.agentPrice ?? 0),
                  promoPrice: val.promoPrice !== undefined ? val.promoPrice : null,
                  isActive: val.isActive !== false,
                };
              }
            }
          } else if (sRow.key === 'service_killswitches' && sRow.value && typeof sRow.value === 'object') {
            killswitches = {
              ...killswitches,
              ...(sRow.value as Partial<ServiceKillswitches>),
            };
          }
        }
      }
    } else if (isSupabaseConfigured()) {
      const sb = await createClient();
      const { data } = await sb
        .from('products')
        .select('id, retail_price, agent_price, promo_price, is_active');
      if (Array.isArray(data)) {
        for (const row of data) {
          const id = String(row.id || '');
          if (!id) continue;
          overrideMap[id] = {
            retailPrice: Number(row.retail_price ?? 0),
            agentPrice: Number(row.agent_price ?? 0),
            promoPrice:
              row.promo_price !== null && row.promo_price !== undefined
                ? Number(row.promo_price)
                : null,
            isActive: row.is_active !== false,
          };
        }
      }
    }
  } catch (err) {
    console.error('getMergedCatalogBundles fallback warning:', err);
  }

  const label = (killswitches.restockLabel || '').trim() || 'Now Restocking...';

  const merged = BUNDLES.map((base) => {
    const ov = overrideMap[base.id];
    const isActive = ov ? ov.isActive !== false : true;
    const locked = isBundleLockedByKillswitch(base, killswitches);
    return {
      ...base,
      retailPrice: ov && ov.retailPrice > 0 ? ov.retailPrice : base.retailPrice,
      agentPrice: ov && ov.agentPrice > 0 ? ov.agentPrice : base.agentPrice,
      promoPrice: ov && ov.promoPrice !== undefined ? ov.promoPrice : base.promoPrice,
      isActive,
      outOfStock: locked || !isActive,
      restockLabel: locked || !isActive ? label : undefined,
    };
  });

  if (options?.includeInactive) {
    return merged;
  }
  return merged;
}
