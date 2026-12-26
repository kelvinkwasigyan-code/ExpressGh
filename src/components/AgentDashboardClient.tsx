'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Package,
  GraduationCap,
  DollarSign,
  Wallet,
  Tag,
  Users,
  Send,
  FileBarChart,
  BarChart3,
  UserCheck,
  ChevronDown,
  Copy,
  Check,
  Plus,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { BUNDLES, BRAND_INFO, formatGHS } from '@/lib/store';
import { createClient } from '@/lib/supabase/client';

type NavSectionId =
  | 'dashboard'
  | 'my-stores'
  | 'products'
  | 'result-checkers'
  | 'transactions'
  | 'withdrawals'
  | 'promo-codes'
  | 'customers'
  | 'message-customers'
  | 'reports'
  | 'performance'
  | 'my-agents';

interface NavItem {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MAIN_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Orders', icon: DollarSign },
  { id: 'products', label: 'Pricing', icon: Package },
  { id: 'my-stores', label: 'My Stores', icon: Store },
  { id: 'result-checkers', label: 'Result Checkers', icon: GraduationCap },
  { id: 'withdrawals', label: 'Withdrawals', icon: Wallet },
];

const GROW_NAV: NavItem[] = [
  { id: 'promo-codes', label: 'Promo Codes', icon: Tag },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'message-customers', label: 'Message Customers', icon: Send },
];

const INSIGHTS_NAV: NavItem[] = [
  { id: 'reports', label: 'Reports', icon: FileBarChart },
  { id: 'performance', label: 'Performance', icon: BarChart3 },
];

const TEAM_NAV: NavItem[] = [{ id: 'my-agents', label: 'My Agents', icon: UserCheck }];

const SAMPLE_TRANSACTIONS: {
  ref: string;
  customer: string;
  item: string;
  amount: number;
  profit: number;
  status: string;
}[] = [];

const SAMPLE_CUSTOMERS: {
  name: string;
  phone: string;
  orders: number;
  totalSpent: number;
  lastOrder: string;
}[] = [];

export function AgentDashboardClient() {
  const router = useRouter();
  const [activeSection, setActiveSection] = useState<NavSectionId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [catalogBundles, setCatalogBundles] = useState(BUNDLES);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);
  const [agentName, setAgentName] = useState('Agent Partner');
  const [agentEmail, setAgentEmail] = useState('agent@xpressdatagh.com');
  const [storeName, setStoreName] = useState('My Data Store');
  const [storeDescription, setStoreDescription] = useState(
    'Fast & reliable MTN, Telecel & AirtelTigo data bundles 24/7.'
  );
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const [dailyOrdersTarget, setDailyOrdersTarget] = useState('50');
  const [supportWhatsapp, setSupportWhatsapp] = useState('0240000000');
  const [region, setRegion] = useState('Greater Accra');
  const [copiedSlug, setCopiedSlug] = useState(false);

  const [promoCodeInput, setPromoCodeInput] = useState('XPRESS5');
  const [promoDiscountInput, setPromoDiscountInput] = useState('5');
  const [promoCodes, setPromoCodes] = useState<{ code: string; discount: string; uses: number }[]>([]);
  const [customPrices, setCustomPrices] = useState<Record<string, number>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('xdg_agent_custom_prices');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [priceDrafts, setPriceDrafts] = useState<Record<string, string>>({});
  const [pricingNetwork, setPricingNetwork] = useState<'ALL' | 'YELLO' | 'TELECEL' | 'AIRTELTIGO'>('ALL');
  const [pricesSavedNotice, setPricesSavedNotice] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('0240000000');
  const [withdrawNotice, setWithdrawNotice] = useState<string | null>(null);
  const [withdrawError, setWithdrawError] = useState<string | null>(null);
  const [withdrawSubmitting, setWithdrawSubmitting] = useState(false);
  const [smsText, setSmsText] = useState(
    'Flash Promo! Grab MTN 5GB Non-Expiry today at discounted rates on our XpressDataGH store.'
  );
  const [smsSentNotice, setSmsSentNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function loadUser() {
      try {
        const rawLocal = window.localStorage.getItem('xdg_agent_store_profile');
        if (rawLocal && mounted) {
          const parsed = JSON.parse(rawLocal);
          if (parsed.fullName) setAgentName(String(parsed.fullName));
          if (parsed.storeName) setStoreName(String(parsed.storeName));
          if (parsed.storeDescription) setStoreDescription(String(parsed.storeDescription));
          if (parsed.storeLogo) setStoreLogo(String(parsed.storeLogo));
          if (parsed.dailyOrdersTarget) setDailyOrdersTarget(String(parsed.dailyOrdersTarget));
          if (parsed.supportWhatsapp) setSupportWhatsapp(String(parsed.supportWhatsapp));
          if (parsed.momoPayout) setWithdrawPhone(String(parsed.momoPayout));
          if (parsed.region) setRegion(String(parsed.region));
          if (parsed.email) setAgentEmail(String(parsed.email));
        }
      } catch {
        // ignore localStorage parse errors
      }

      try {
        const supabase = createClient();
        const { data } = await supabase.auth.getUser();
        if (!mounted || !data.user) return;
        const meta = data.user.user_metadata || {};
        if (meta.full_name) setAgentName(String(meta.full_name));
        if (meta.store_name) setStoreName(String(meta.store_name));
        if (meta.store_description) setStoreDescription(String(meta.store_description));
        if (meta.daily_orders_target) setDailyOrdersTarget(String(meta.daily_orders_target));
        if (meta.support_whatsapp) setSupportWhatsapp(String(meta.support_whatsapp));
        if (meta.momo_payout) setWithdrawPhone(String(meta.momo_payout));
        if (meta.region) setRegion(String(meta.region));
        if (data.user.email) setAgentEmail(data.user.email);
      } catch {
        // Fallback when Supabase session is not active
      }
    }
    void loadUser();
    return () => {
      mounted = false;
    };
  }, []);

  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [slugInput, setSlugInput] = useState('');
  const [storeSaveSaving, setStoreSaveSaving] = useState(false);
  const [storeSaveNotice, setStoreSaveNotice] = useState<string | null>(null);
  const [storeSaveError, setStoreSaveError] = useState<string | null>(null);
  const [priceSaveError, setPriceSaveError] = useState<string | null>(null);
  const cleanSlug = useMemo(() => {
    const source = slugInput.trim() || savedSlug || storeName || agentName;
    const clean = source
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return clean || 'my-data-store';
  }, [slugInput, savedSlug, storeName, agentName]);
  const storeSlug = `/s/${cleanSlug}`;

  const [totalSales, setTotalSales] = useState(0);
  const [netProfit, setNetProfit] = useState(0);
  const [activeCustomers, setActiveCustomers] = useState(0);
  const [channelJoined, setChannelJoined] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem('xdg_channel_joined') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    let active = true;
    fetch('/api/pricing', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.bundles) && data.bundles.length > 0) {
          setCatalogBundles(data.bundles);
        }
      })
      .catch(() => {
        // Keep initial fallback wallet balance
      });

    fetch('/api/agent/store', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data?.store) return;
        const st = data.store;
        if (st.store_name) setStoreName(String(st.store_name));
        if (st.store_logo) setStoreLogo(String(st.store_logo));
        if (st.support_whatsapp) setSupportWhatsapp(String(st.support_whatsapp));
        if (st.store_slug) {
          setSavedSlug(String(st.store_slug));
          setSlugInput(String(st.store_slug));
        }
        if (st.momo_payout) setWithdrawPhone(String(st.momo_payout));
        if (st.custom_prices && typeof st.custom_prices === 'object') {
          setCustomPrices(st.custom_prices as Record<string, number>);
        }
      })
      .catch(() => {
        // Keep localStorage fallback
      });

    fetch('/api/agent/overview', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (typeof data.totalSales === 'number') setTotalSales(data.totalSales);
        if (typeof data.netProfit === 'number') setNetProfit(data.netProfit);
        if (typeof data.activeCustomers === 'number') setActiveCustomers(data.activeCustomers);
      })
      .catch(() => {
        // Keep zero fallback on error
      });

    const handleSectionEvent = (e: Event) => {
      const detail = (e as CustomEvent<NavSectionId>).detail;
      if (detail) setActiveSection(detail);
    };
    const handleChannelSync = () => {
      try {
        setChannelJoined(window.localStorage.getItem('xdg_channel_joined') === '1');
      } catch {
        // ignore
      }
    };
    window.addEventListener('xdg:agent-section', handleSectionEvent);
    window.addEventListener('xdg:channel-joined-changed', handleChannelSync);

    return () => {
      active = false;
      window.removeEventListener('xdg:agent-section', handleSectionEvent);
      window.removeEventListener('xdg:channel-joined-changed', handleChannelSync);
    };
  }, []);
  const dataProducts = useMemo(
    () =>
      catalogBundles.filter(
        (b) =>
          (b.category === 'non_expiry_data' || b.category === '90_day_data') &&
          (pricingNetwork === 'ALL' || b.network === pricingNetwork)
      ),
    [catalogBundles, pricingNetwork]
  );
  const checkerProducts = useMemo(
    () => catalogBundles.filter((b) => b.category === 'result_checker'),
    [catalogBundles]
  );

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    router.push('/agent');
  }

  function handleCopyStoreLink() {
    const url = `https://${cleanSlug}.${BRAND_INFO.domain.toLowerCase()}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    setCopiedSlug(true);
    setTimeout(() => setCopiedSlug(false), 2000);
  }

  async function saveAgentStoreToServer(pricesToSave: Record<string, number>) {
    setPriceSaveError(null);
    try {
      window.localStorage.setItem('xdg_agent_custom_prices', JSON.stringify(pricesToSave));
    } catch {
      // ignore
    }
    try {
      const res = await fetch('/api/agent/store', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName,
          storeSlug: cleanSlug,
          storeLogo,
          supportWhatsapp,
          momoPayout: withdrawPhone,
          customPrices: pricesToSave,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPriceSaveError(data?.error || 'Could not sync store prices to server.');
        return;
      }
      if (data?.store?.store_slug) setSavedSlug(String(data.store.store_slug));
      setPricesSavedNotice(true);
      setTimeout(() => setPricesSavedNotice(false), 2500);
    } catch {
      setPriceSaveError('Network error saving store prices.');
    }
  }

  function renderNavGroup(title: string | null, items: NavItem[]) {
    return (
      <div className="space-y-1">
        {title && (
          <p className="px-3 pt-3 pb-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
            {title}
          </p>
        )}
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${active
                ? 'bg-[linear-gradient(135deg,#1677FF_0%,#00B4FF_100%)] text-white shadow-sm shadow-[#1677FF]/25'
                : 'text-[#071B3A]/75 hover:bg-[#00D9FF]/12 hover:text-[#145DA0]'
                }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#1677FF]/70'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div className="min-h-svh bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_45%,#F3F6FA_100%)] text-[#071B3A] overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {storeLogo ? (
              <Image
                src={storeLogo}
                alt={storeName}
                width={38}
                height={38}
                unoptimized
                className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200/80"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-[#071B3A] text-[#00D9FF] flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#071B3A] truncate">{storeName}</p>
              <p className="text-[11px] font-medium text-slate-500 truncate slashed-zero">
                {cleanSlug}.{BRAND_INFO.domain.toLowerCase()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/store"
              className="hidden sm:inline-flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 text-[#071B3A] text-xs font-bold whitespace-nowrap transition-colors"
            >
              Main Store
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:text-rose-600 hover:border-rose-200 whitespace-nowrap transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Open agent menu"
              className="md:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {!channelJoined && (
        <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3">
          <div className="rounded-2xl bg-white/90 backdrop-blur-xl border border-[#16A34A]/25 shadow-xs px-4 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Image
                src="/whatsapp.png"
                alt="WhatsApp Channel"
                width={24}
                height={24}
                className="w-6 h-6 object-contain shrink-0"
              />
              <p className="text-xs font-semibold text-[#071B3A] truncate">
                Join our WhatsApp Channel for instant restocks &amp; agent promo drops
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={BRAND_INFO.whatsappChannelUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold whitespace-nowrap transition-colors"
              >
                Join Channel
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
              <button
                type="button"
                aria-label="Dismiss WhatsApp channel banner"
                onClick={() => {
                  setChannelJoined(true);
                  try {
                    window.localStorage.setItem('xdg_channel_joined', '1');
                    window.dispatchEvent(new CustomEvent('xdg:channel-joined-changed'));
                  } catch {
                    // ignore
                  }
                }}
                className="p-1.5 rounded-full text-slate-400 hover:text-[#071B3A] hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 md:pb-6 flex flex-col md:flex-row gap-5 items-start">

        {/* Mobile Hamburger Slide-Over Drawer (Right Side with GPU Animation) */}
        <div
          aria-hidden={!mobileNavOpen}
          className={`fixed inset-0 z-50 flex justify-end md:hidden transition-opacity duration-300 ease-out ${
            mobileNavOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div
            className="fixed inset-0 bg-[#071B3A]/40 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Agent Navigation Drawer"
            className={`relative z-10 w-[300px] max-w-[85vw] h-svh bg-white border-l border-slate-200 shadow-2xl flex flex-col overflow-y-auto p-4 space-y-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              mobileNavOpen ? 'translate-x-0' : 'translate-x-full'
            }`}
          >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5 min-w-0">
                  {storeLogo ? (
                    <Image
                      src={storeLogo}
                      alt={storeName}
                      width={36}
                      height={36}
                      unoptimized
                      className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200/80"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-xl bg-[#071B3A] text-[#00D9FF] flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-[#071B3A] truncate">{storeName}</p>
                    <p className="text-[11px] font-medium text-slate-500 truncate slashed-zero">
                      {cleanSlug}.{BRAND_INFO.domain.toLowerCase()}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label="Close agent menu"
                  className="w-8 h-8 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1 flex-1 overflow-y-auto pr-1">
                {renderNavGroup(null, MAIN_NAV)}
                {renderNavGroup('GROW', GROW_NAV)}
                {renderNavGroup('INSIGHTS', INSIGHTS_NAV)}
                {renderNavGroup('TEAM', TEAM_NAV)}
              </nav>

              <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
                <Link
                  href="/store"
                  onClick={() => setMobileNavOpen(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap transition-colors"
                >
                  Main Store
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false);
                    void handleSignOut();
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-rose-600 whitespace-nowrap transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </aside>
        </div>

        {/* Desktop Sidebar */}
        <aside className="hidden md:block w-64 shrink-0 rounded-[24px] bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-[0_10px_32px_rgba(7,27,58,0.06)] p-4 space-y-4 md:sticky md:top-20">
          <div className="px-1">
            <p className="text-sm font-extrabold text-[#071B3A]">Agent Store</p>
            <p className="text-[11px] font-medium text-slate-500">Seller Dashboard</p>
          </div>

          <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              {storeLogo ? (
                <Image
                  src={storeLogo}
                  alt={storeName}
                  width={36}
                  height={36}
                  unoptimized
                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-slate-200/80"
                />
              ) : (
                <div className="w-9 h-9 rounded-xl bg-[#071B3A] text-[#00D9FF] flex items-center justify-center shrink-0">
                  <Store className="w-4 h-4" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#071B3A] truncate">{storeName}</p>
                <p className="text-[11px] font-medium text-slate-500 truncate slashed-zero">
                  {cleanSlug}.{BRAND_INFO.domain.toLowerCase()}
                </p>
              </div>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
          </div>

          <nav className="space-y-1 max-h-[60vh] md:max-h-[calc(100vh-280px)] overflow-y-auto pr-1">
            {renderNavGroup(null, MAIN_NAV)}
            {renderNavGroup('GROW', GROW_NAV)}
            {renderNavGroup('INSIGHTS', INSIGHTS_NAV)}
            {renderNavGroup('TEAM', TEAM_NAV)}
          </nav>

          <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <Link
              href="/store?tier=agent"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap transition-colors"
            >
              Quick Buy
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-rose-600 whitespace-nowrap transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0 w-full space-y-5 overflow-x-hidden">
          {activeSection === 'dashboard' && (
            <div className="space-y-5 animate-tab-enter">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-[#071B3A]">
                    Welcome back, {agentName}
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500">{agentEmail}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyStoreLink}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs font-bold text-[#071B3A] hover:bg-slate-50 whitespace-nowrap shadow-2xs"
                >
                  {copiedSlug ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5 text-[#1677FF]" />}
                  {copiedSlug ? 'Store Link Copied' : 'Copy Store Link'}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <div className="min-w-0 min-h-[96px] sm:min-h-[112px] rounded-2xl bg-[linear-gradient(135deg,#1677FF_0%,#00A6FF_100%)] text-white p-3.5 sm:p-4 shadow-md shadow-[#1677FF]/20 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10px] sm:text-[11px] font-bold text-white/90 uppercase tracking-wide truncate">Sales</p>
                    <span className="hidden sm:flex w-7 h-7 rounded-lg bg-white/20 text-white items-center justify-center shrink-0">
                      <DollarSign className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-base sm:text-2xl font-extrabold tabular-nums slashed-zero truncate">{formatGHS(totalSales)}</p>
                  <p className="text-[10px] sm:text-[11px] text-white/85 font-semibold truncate">{totalSales > 0 ? 'Live sales' : 'No sales'}</p>
                </div>

                <div className="min-w-0 min-h-[96px] sm:min-h-[112px] rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#10B981_100%)] text-white p-3.5 sm:p-4 shadow-md shadow-emerald-600/20 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10px] sm:text-[11px] font-bold text-white/90 uppercase tracking-wide truncate">Profit</p>
                    <span className="hidden sm:flex w-7 h-7 rounded-lg bg-white/20 text-white items-center justify-center shrink-0">
                      <BarChart3 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-base sm:text-2xl font-extrabold tabular-nums slashed-zero truncate">{formatGHS(netProfit)}</p>
                  <p className="text-[10px] sm:text-[11px] text-white/85 font-semibold truncate">Withdrawable</p>
                </div>

                <div className="min-w-0 min-h-[96px] sm:min-h-[112px] rounded-2xl bg-[linear-gradient(135deg,#F59E0B_0%,#FFCC00_100%)] text-[#071B3A] p-3.5 sm:p-4 shadow-md shadow-amber-500/20 flex flex-col justify-between gap-2">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[10px] sm:text-[11px] font-bold text-[#071B3A]/85 uppercase tracking-wide truncate">Customers</p>
                    <span className="hidden sm:flex w-7 h-7 rounded-lg bg-[#071B3A]/12 text-[#071B3A] items-center justify-center shrink-0">
                      <Users className="w-3.5 h-3.5" />
                    </span>
                  </div>
                  <p className="text-base sm:text-2xl font-extrabold tabular-nums slashed-zero truncate">{activeCustomers}</p>
                  <p className="text-[10px] sm:text-[11px] text-[#071B3A]/80 font-bold truncate">Active</p>
                </div>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#071B3A]">Recent Store Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveSection('transactions')}
                    className="text-xs font-bold text-[#1677FF] hover:underline whitespace-nowrap"
                  >
                    View All
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 text-slate-400 uppercase text-[10px]">
                        <th className="py-2 pr-3">Reference</th>
                        <th className="py-2 pr-3">Customer</th>
                        <th className="py-2 pr-3">Bundle</th>
                        <th className="py-2 pr-3">Amount</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {SAMPLE_TRANSACTIONS.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-6 text-center text-xs text-slate-400">
                            No store orders yet. Share your store link or place an order to get started.
                          </td>
                        </tr>
                      ) : (
                        SAMPLE_TRANSACTIONS.map((tx) => (
                          <tr key={tx.ref}>
                            <td className="py-2.5 pr-3 font-mono font-semibold slashed-zero">{tx.ref}</td>
                            <td className="py-2.5 pr-3 slashed-zero">{tx.customer}</td>
                            <td className="py-2.5 pr-3 font-medium">{tx.item}</td>
                            <td className="py-2.5 pr-3 font-bold slashed-zero">{formatGHS(tx.amount)}</td>
                            <td className="py-2.5">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${tx.status === 'DELIVERED'
                                  ? 'bg-[#16A34A]/10 text-[#16A34A]'
                                  : 'bg-amber-500/10 text-amber-700'
                                  }`}
                              >
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'my-stores' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">My Stores</h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Share your personal agent storefront link with customers so every order earns you a margin.
              </p>
              <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  {storeLogo && (
                    <Image
                      src={storeLogo}
                      alt={storeName}
                      width={48}
                      height={48}
                      unoptimized
                      className="w-12 h-12 rounded-2xl object-cover shrink-0 border border-slate-200/80"
                    />
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-bold text-[#071B3A]">{storeName}</p>
                    <p className="text-xs text-slate-600">{storeDescription}</p>
                    <p className="text-xs font-mono text-[#1677FF] truncate slashed-zero">
                      https://{cleanSlug}.{BRAND_INFO.domain.toLowerCase()}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600 font-medium slashed-zero">
                      <span>Support WhatsApp: <strong>{supportWhatsapp}</strong></span>
                      <span>&bull;</span>
                      <span>Daily Target: <strong>{dailyOrdersTarget} orders/day</strong></span>
                      <span>&bull;</span>
                      <span>Region: <strong>{region}</strong></span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleCopyStoreLink}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap"
                  >
                    {copiedSlug ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedSlug ? 'Copied' : 'Copy Link'}
                  </button>
                  <a
                    href={`https://${cleanSlug}.${BRAND_INFO.domain.toLowerCase()}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Open
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Customize Store Name &amp; Link
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Store Name
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => {
                        setStoreName(e.target.value);
                        setStoreSaveError(null);
                      }}
                      placeholder="e.g. FastNet Data Hub"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-semibold text-[#071B3A]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Custom Store Slug ({BRAND_INFO.domain}/s/...)
                    </label>
                    <input
                      type="text"
                      value={slugInput}
                      onChange={(e) => {
                        setSlugInput(
                          e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-')
                        );
                        setStoreSaveError(null);
                      }}
                      placeholder={cleanSlug}
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-mono text-[#071B3A] slashed-zero"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Support WhatsApp Number
                    </label>
                    <input
                      type="tel"
                      value={supportWhatsapp}
                      onChange={(e) => {
                        setSupportWhatsapp(e.target.value);
                        setStoreSaveError(null);
                      }}
                      placeholder="0240000000"
                      className="w-full px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-mono text-[#071B3A] slashed-zero"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-semibold text-[#071B3A] cursor-pointer hover:bg-slate-200/60">
                    <span>{storeLogo ? 'Change Store Logo' : 'Upload Store Logo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result !== 'string') return;
                          const img = new window.Image();
                          img.onload = () => {
                            const max = 160;
                            const scale = Math.min(1, max / Math.max(img.width, img.height));
                            const w = Math.max(1, Math.round(img.width * scale));
                            const h = Math.max(1, Math.round(img.height * scale));
                            const canvas = document.createElement('canvas');
                            canvas.width = w;
                            canvas.height = h;
                            const ctx = canvas.getContext('2d');
                            if (ctx) {
                              ctx.drawImage(img, 0, 0, w, h);
                              setStoreLogo(canvas.toDataURL('image/png', 0.9));
                            } else {
                              setStoreLogo(reader.result as string);
                            }
                          };
                          img.src = reader.result;
                        };
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                  {storeLogo && (
                    <button
                      type="button"
                      onClick={() => setStoreLogo(null)}
                      className="text-xs font-semibold text-rose-600 hover:underline"
                    >
                      Remove Logo
                    </button>
                  )}
                </div>
                {storeSaveError && (
                  <p className="text-xs font-semibold text-rose-600">{storeSaveError}</p>
                )}
                {storeSaveNotice && (
                  <p className="text-xs font-semibold text-[#16A34A]">{storeSaveNotice}</p>
                )}
                <button
                  type="button"
                  disabled={storeSaveSaving}
                  onClick={async () => {
                    setStoreSaveError(null);
                    setStoreSaveNotice(null);
                    setStoreSaveSaving(true);
                    try {
                      const res = await fetch('/api/agent/store', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          storeName,
                          storeSlug: cleanSlug,
                          storeLogo,
                          supportWhatsapp,
                          momoPayout: withdrawPhone,
                          customPrices,
                        }),
                      });
                      const data = await res.json().catch(() => ({}));
                      if (!res.ok) {
                        setStoreSaveError(data?.error || 'Could not update store link.');
                        return;
                      }
                      if (data?.store?.store_slug) {
                        setSavedSlug(String(data.store.store_slug));
                        setSlugInput(String(data.store.store_slug));
                      }
                      setStoreSaveNotice('Store name and link updated!');
                    } catch {
                      setStoreSaveError('Network error updating store.');
                    } finally {
                      setStoreSaveSaving(false);
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap disabled:opacity-60"
                >
                  {storeSaveSaving ? 'Saving...' : 'Save Store Link'}
                </button>
              </div>
            </div>
          )}

          {activeSection === 'products' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4 animate-tab-enter">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#071B3A]">
                    Pricing &amp; Margins
                  </h2>
                  <p className="text-xs text-slate-500">
                    Set your selling price per bundle. Your profit updates automatically.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void saveAgentStoreToServer(customPrices)}
                    className="px-4 py-2 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap transition-colors"
                  >
                    {pricesSavedNotice ? 'Prices Saved & Live!' : 'Save Prices'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomPrices({});
                      setPriceDrafts({});
                    }}
                    className="px-4 py-2 rounded-full bg-[#F3F6FA] hover:bg-slate-200/80 text-[#071B3A] text-xs font-bold whitespace-nowrap transition-colors"
                  >
                    Reset All
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL' as const, label: 'All Networks' },
                  { id: 'YELLO' as const, label: 'MTN' },
                  { id: 'TELECEL' as const, label: 'Telecel' },
                  { id: 'AIRTELTIGO' as const, label: 'AirtelTigo' },
                ].map((net) => (
                  <button
                    key={net.id}
                    type="button"
                    onClick={() => setPricingNetwork(net.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                      pricingNetwork === net.id
                        ? 'bg-[#1677FF] text-white'
                        : 'bg-[#F3F6FA] text-slate-600 hover:text-[#071B3A]'
                    }`}
                  >
                    {net.label}
                  </button>
                ))}
              </div>
              {priceSaveError && (
                <p className="text-xs font-semibold text-rose-600">{priceSaveError}</p>
              )}
              {/* Mobile Stacked Pricing Cards (Zero Horizontal Scroll) */}
              <div className="sm:hidden space-y-2.5">
                {dataProducts.map((b) => {
                  const sellingPrice = customPrices[b.id] ?? b.retailPrice;
                  const draftValue =
                    priceDrafts[b.id] !== undefined
                      ? priceDrafts[b.id]
                      : String(sellingPrice);
                  const parsedDraft = parseFloat(draftValue);
                  const livePrice = Number.isFinite(parsedDraft) ? parsedDraft : sellingPrice;
                  const profit = livePrice - b.agentPrice;
                  const isCustomized = customPrices[b.id] !== undefined;

                  return (
                    <div
                      key={b.id}
                      className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#071B3A] truncate">
                            {b.networkLabel} &bull; {b.volumeLabel}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Cost: <strong className="text-[#1677FF] slashed-zero">{formatGHS(b.agentPrice)}</strong>
                          </p>
                        </div>
                        <span
                          className={`text-xs font-extrabold slashed-zero whitespace-nowrap ${
                            profit >= 0 ? 'text-[#16A34A]' : 'text-rose-600'
                          }`}
                        >
                          {profit >= 0 ? '+' : ''}
                          {formatGHS(profit)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          value={draftValue}
                          onChange={(e) => {
                            const raw = e.target.value.replace(/[^0-9.]/g, '');
                            setPriceDrafts((prev) => ({ ...prev, [b.id]: raw }));
                            const val = parseFloat(raw);
                            if (Number.isFinite(val)) {
                              setCustomPrices((prev) => ({ ...prev, [b.id]: val }));
                            }
                          }}
                          onBlur={() => {
                            const val = parseFloat(priceDrafts[b.id] ?? '');
                            const clamped = Number.isFinite(val)
                              ? Number(Math.max(b.agentPrice, val).toFixed(2))
                              : b.retailPrice;
                            setCustomPrices((prev) => ({ ...prev, [b.id]: clamped }));
                            setPriceDrafts((prev) => {
                              const next = { ...prev };
                              delete next[b.id];
                              return next;
                            });
                          }}
                          aria-label={`Selling price for ${b.networkLabel} ${b.volumeLabel}`}
                          className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-[#071B3A] slashed-zero"
                        />
                        {isCustomized && (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomPrices((prev) => {
                                const next = { ...prev };
                                delete next[b.id];
                                return next;
                              });
                              setPriceDrafts((prev) => {
                                const next = { ...prev };
                                delete next[b.id];
                                return next;
                              });
                            }}
                            className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 whitespace-nowrap"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden sm:block overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                      <th className="py-2 pr-3">Network</th>
                      <th className="py-2 pr-3">Bundle</th>
                      <th className="py-2 pr-3">Agent Cost</th>
                      <th className="py-2 pr-3">Your Selling Price (GHS)</th>
                      <th className="py-2">Your Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dataProducts.map((b) => {
                      const sellingPrice = customPrices[b.id] ?? b.retailPrice;
                      const draftValue =
                        priceDrafts[b.id] !== undefined
                          ? priceDrafts[b.id]
                          : String(sellingPrice);
                      const parsedDraft = parseFloat(draftValue);
                      const livePrice = Number.isFinite(parsedDraft) ? parsedDraft : sellingPrice;
                      const profit = livePrice - b.agentPrice;
                      const isCustomized = customPrices[b.id] !== undefined;
                      return (
                        <tr key={b.id}>
                          <td className="py-2.5 pr-3 font-bold text-[#071B3A]">{b.networkLabel}</td>
                          <td className="py-2.5 pr-3 whitespace-nowrap">
                            {b.volumeLabel} ({b.validity})
                          </td>
                          <td className="py-2.5 pr-3 font-extrabold text-[#1677FF] slashed-zero">
                            {formatGHS(b.agentPrice)}
                          </td>
                          <td className="py-2.5 pr-3">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                inputMode="decimal"
                                value={draftValue}
                                onChange={(e) => {
                                  const raw = e.target.value.replace(/[^0-9.]/g, '');
                                  setPriceDrafts((prev) => ({ ...prev, [b.id]: raw }));
                                  const val = parseFloat(raw);
                                  if (Number.isFinite(val)) {
                                    setCustomPrices((prev) => ({ ...prev, [b.id]: val }));
                                  }
                                }}
                                onBlur={() => {
                                  const val = parseFloat(priceDrafts[b.id] ?? '');
                                  const clamped = Number.isFinite(val)
                                    ? Number(Math.max(b.agentPrice, val).toFixed(2))
                                    : b.retailPrice;
                                  setCustomPrices((prev) => ({ ...prev, [b.id]: clamped }));
                                  setPriceDrafts((prev) => {
                                    const next = { ...prev };
                                    delete next[b.id];
                                    return next;
                                  });
                                }}
                                aria-label={`Selling price for ${b.networkLabel} ${b.volumeLabel}`}
                                className="w-24 px-2.5 py-1.5 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-bold text-[#071B3A] slashed-zero"
                              />
                              {isCustomized && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCustomPrices((prev) => {
                                      const next = { ...prev };
                                      delete next[b.id];
                                      return next;
                                    });
                                    setPriceDrafts((prev) => {
                                      const next = { ...prev };
                                      delete next[b.id];
                                      return next;
                                    });
                                  }}
                                  className="text-[11px] font-semibold text-slate-400 hover:text-[#1677FF] whitespace-nowrap"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                          </td>
                          <td
                            className={`py-2.5 font-bold slashed-zero whitespace-nowrap ${
                              profit >= 0 ? 'text-[#16A34A]' : 'text-rose-600'
                            }`}
                          >
                            {profit >= 0 ? '+' : ''}
                            {formatGHS(profit)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSection === 'result-checkers' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Result Checkers (WAEC / BECE)</h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Purchase instant WAEC &amp; BECE result checker PINs at agent wholesale rates.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {checkerProducts.map((c) => (
                  <div key={c.id} className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#071B3A]">{c.title}</p>
                      <p className="text-xs text-slate-500 slashed-zero">
                        Agent Rate: <strong className="text-[#1677FF]">{formatGHS(c.agentPrice)}</strong>
                      </p>
                    </div>
                    <Link
                      href="/store?tier=agent"
                      className="px-4 py-2 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap"
                    >
                      Buy PIN
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'transactions' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Transactions Ledger</h2>
              {/* Mobile Stacked Transactions */}
              <div className="sm:hidden space-y-2.5">
                {SAMPLE_TRANSACTIONS.map((tx) => (
                  <div
                    key={tx.ref}
                    className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-3.5 space-y-1.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#071B3A] slashed-zero">{tx.ref}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#16A34A]/10 text-[#16A34A] text-[10px] font-bold">
                        {tx.status}
                      </span>
                    </div>
                    <p className="font-semibold text-[#071B3A]">{tx.item}</p>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 slashed-zero">
                      <span>{tx.customer}</span>
                      <span>
                        <strong className="text-[#071B3A]">{formatGHS(tx.amount)}</strong> &bull;{' '}
                        <strong className="text-[#16A34A]">+{formatGHS(tx.profit)}</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden sm:block overflow-x-auto -mx-2 px-2">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 uppercase text-[10px]">
                      <th className="py-2 pr-3">Ref</th>
                      <th className="py-2 pr-3">Recipient</th>
                      <th className="py-2 pr-3">Item</th>
                      <th className="py-2 pr-3">Paid</th>
                      <th className="py-2 pr-3">Profit</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {SAMPLE_TRANSACTIONS.map((tx) => (
                      <tr key={tx.ref}>
                        <td className="py-2.5 pr-3 font-mono font-semibold slashed-zero">{tx.ref}</td>
                        <td className="py-2.5 pr-3 slashed-zero">{tx.customer}</td>
                        <td className="py-2.5 pr-3">{tx.item}</td>
                        <td className="py-2.5 pr-3 font-bold slashed-zero">{formatGHS(tx.amount)}</td>
                        <td className="py-2.5 pr-3 font-bold text-[#16A34A] slashed-zero">+{formatGHS(tx.profit)}</td>
                        <td className="py-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#16A34A]/10 text-[#16A34A] text-[10px] font-bold">
                            {tx.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSection === 'withdrawals' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Withdrawals</h2>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm text-slate-600 slashed-zero">
                  Available profit balance: <strong>{formatGHS(netProfit)}</strong>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-500 font-medium slashed-zero">
                  Minimum withdrawal: <strong>GHS 30.00</strong> • Requests notify admin for manual MoMo payout.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="number"
                  min={30}
                  step="0.01"
                  value={withdrawAmount}
                  onChange={(e) => {
                    setWithdrawAmount(e.target.value);
                    setWithdrawError(null);
                  }}
                  placeholder="Amount (min GHS 30.00)"
                  className="px-4 py-2.5 rounded-xl bg-[#F3F6FA] border border-slate-200 text-sm slashed-zero"
                />
                <input
                  type="tel"
                  value={withdrawPhone}
                  onChange={(e) => {
                    setWithdrawPhone(e.target.value);
                    setWithdrawError(null);
                  }}
                  placeholder="MoMo Number (0240000000)"
                  className="px-4 py-2.5 rounded-xl bg-[#F3F6FA] border border-slate-200 text-sm slashed-zero"
                />
              </div>
              {withdrawError && <p className="text-xs font-semibold text-red-600">{withdrawError}</p>}
              {withdrawNotice && <p className="text-xs font-semibold text-[#16A34A]">{withdrawNotice}</p>}
              <button
                type="button"
                disabled={withdrawSubmitting}
                onClick={async () => {
                  setWithdrawError(null);
                  setWithdrawNotice(null);
                  const amount = Number(withdrawAmount);
                  const phone = withdrawPhone.trim();
                  if (!Number.isFinite(amount) || amount < 30) {
                    setWithdrawError('Minimum withdrawal amount is GHS 30.00.');
                    return;
                  }
                  if (amount > netProfit) {
                    setWithdrawError(`Insufficient profit balance. Available: ${formatGHS(netProfit)}.`);
                    return;
                  }
                  if (!phone) {
                    setWithdrawError('Enter a valid MoMo number.');
                    return;
                  }
                  setWithdrawSubmitting(true);
                  try {
                    const res = await fetch('/api/agent/overview', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ amount, phone, email: agentEmail || undefined }),
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                      setWithdrawError(data?.error || 'Could not submit withdrawal request.');
                      return;
                    }
                    setWithdrawNotice(
                      data?.message ||
                        `Withdrawal request for ${formatGHS(amount)} to ${phone} submitted. Admin has been notified.`
                    );
                    setWithdrawAmount('');
                  } catch {
                    setWithdrawError('Network error submitting withdrawal request. Please try again.');
                  } finally {
                    setWithdrawSubmitting(false);
                  }
                }}
                className="px-5 py-2.5 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap disabled:opacity-60"
              >
                {withdrawSubmitting ? 'Submitting...' : 'Request MoMo Payout'}
              </button>
            </div>
          )}

          {activeSection === 'promo-codes' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Promo Codes</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                  placeholder="CODE"
                  className="px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs font-mono uppercase"
                />
                <input
                  type="number"
                  value={promoDiscountInput}
                  onChange={(e) => setPromoDiscountInput(e.target.value)}
                  placeholder="% Off"
                  className="w-24 px-3.5 py-2 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs slashed-zero"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!promoCodeInput.trim()) return;
                    setPromoCodes((prev) => [
                      { code: promoCodeInput.trim(), discount: `${promoDiscountInput || 5}%`, uses: 0 },
                      ...prev,
                    ]);
                  }}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Code
                </button>
              </div>
              <div className="space-y-2">
                {promoCodes.map((p) => (
                  <div key={p.code} className="rounded-xl bg-[#F3F6FA] px-4 py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-bold text-[#071B3A]">{p.code}</span>
                      <span className="ml-2 text-slate-500">{p.discount} off &bull; {p.uses} uses</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#16A34A]/10 text-[#16A34A] font-bold">Active</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'customers' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Customers</h2>
              <div className="divide-y divide-slate-100">
                {SAMPLE_CUSTOMERS.map((c) => (
                  <div key={c.phone} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-[#071B3A]">{c.name}</p>
                      <p className="text-slate-500 slashed-zero">{c.phone} &bull; {c.orders} orders</p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-[#071B3A] slashed-zero">{formatGHS(c.totalSpent)}</p>
                      <p className="text-slate-400">{c.lastOrder}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeSection === 'message-customers' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Message Customers</h2>
              <textarea
                rows={4}
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                className="w-full rounded-2xl bg-[#F3F6FA] border border-slate-200 p-3.5 text-xs sm:text-sm"
              />
              {smsSentNotice && <p className="text-xs font-semibold text-[#16A34A]">{smsSentNotice}</p>}
              <button
                type="button"
                onClick={() => setSmsSentNotice(`Campaign queued for ${SAMPLE_CUSTOMERS.length} active customers.`)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                Send Broadcast
              </button>
            </div>
          )}

          {activeSection === 'reports' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Sales &amp; Profit Reports</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-2xl bg-[#F3F6FA] p-4">
                  <p className="text-[11px] text-slate-500 uppercase font-bold">Gross Volume</p>
                  <p className="text-xl font-extrabold mt-1 slashed-zero">{formatGHS(totalSales)}</p>
                </div>
                <div className="rounded-2xl bg-[#F3F6FA] p-4">
                  <p className="text-[11px] text-slate-500 uppercase font-bold">Wholesale Cost</p>
                  <p className="text-xl font-extrabold mt-1 slashed-zero">
                    {formatGHS(Math.max(0, totalSales - netProfit))}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#F3F6FA] p-4">
                  <p className="text-[11px] text-slate-500 uppercase font-bold">Net Margin</p>
                  <p className="text-xl font-extrabold text-[#16A34A] mt-1 slashed-zero">{formatGHS(netProfit)}</p>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'performance' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">Store Performance</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>MTN Data Bundles</span>
                    <span className="slashed-zero">0%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full w-0 bg-[#FFCC00] rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>Telecel Data Bundles</span>
                    <span className="slashed-zero">0%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full w-0 bg-[#E11D48] rounded-full" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-bold mb-1">
                    <span>AirtelTigo &amp; Digital</span>
                    <span className="slashed-zero">0%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full w-0 bg-[#1677FF] rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeSection === 'my-agents' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 p-6 space-y-4 animate-tab-enter">
              <h2 className="text-lg font-extrabold text-[#071B3A]">My Agents (Team)</h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Invite sub-agents under your store network and earn commissions on their bundle volume.
              </p>
              <div className="rounded-2xl bg-[#F3F6FA] p-4 flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#071B3A]">0 Active Sub-Agents</span>
                <span className="font-bold text-[#16A34A] slashed-zero">+GHS 0.00 Commission</span>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Agent Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-slate-200/80 px-2 py-1.5 shadow-[0_-8px_24px_rgba(7,27,58,0.08)]"
      >
        <div className="grid grid-cols-5 gap-1">
          {[
            { id: 'dashboard' as NavSectionId, label: 'Dashboard', icon: LayoutDashboard },
            { id: 'transactions' as NavSectionId, label: 'Orders', icon: DollarSign },
            { id: 'products' as NavSectionId, label: 'Pricing', icon: Package },
            { id: 'my-stores' as NavSectionId, label: 'Stores', icon: Store },
            { id: 'withdrawals' as NavSectionId, label: 'Payouts', icon: Wallet },
          ].map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#1677FF]/12 text-[#1677FF]'
                    : 'text-slate-500 hover:text-[#071B3A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}