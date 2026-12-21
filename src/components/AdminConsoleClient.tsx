'use client';

import { useCallback, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  LayoutDashboard,
  ShoppingBag,
  Wallet,
  Users,
  DollarSign,
  LogOut,
  Lock,
  RefreshCw,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Activity,
} from 'lucide-react';
import { BUNDLES, formatGHS, type DataOrder } from '@/lib/store';

type AdminTab = 'overview' | 'orders' | 'pricing' | 'agents' | 'payouts';
type OrderFilter = 'all' | 'DELIVERED' | 'PROCESSING' | 'ON HOLD' | 'REFUNDED';

const STATUS_STYLE: Record<string, string> = {
  DELIVERED: 'bg-[#16A34A]/12 text-[#15803D] border-[#16A34A]/25',
  PROCESSING: 'bg-[#1677FF]/12 text-[#1677FF] border-[#1677FF]/25',
  'ON HOLD': 'bg-amber-500/12 text-amber-700 border-amber-500/25',
  REFUNDED: 'bg-rose-500/12 text-rose-600 border-rose-500/25',
};

export function AdminConsoleClient() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('1234');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<DataOrder[]>([]);
  const [stockBalance, setStockBalance] = useState<number>(0);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');

  const loadConsoleData = useCallback(async (adminPin: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const [overviewRes, pricingRes, statusRes] = await Promise.all([
        fetch('/api/admin/overview', {
          headers: { 'x-admin-pin': adminPin },
          cache: 'no-store',
        }),
        fetch('/api/pricing', { cache: 'no-store' }),
        fetch('/api/delivery-status?network=YELLO', { cache: 'no-store' }),
      ]);

      if (overviewRes.status === 401) {
        setAuthError('Invalid admin PIN.');
        setUnlocked(false);
        return false;
      }

      if (overviewRes.ok) {
        const ov = await overviewRes.json();
        if (Array.isArray(ov.orders)) setOrders(ov.orders);
      }
      if (pricingRes.ok) {
        const pr = await pricingRes.json();
        if (typeof pr.walletBalance === 'number') setStockBalance(pr.walletBalance);
      }
      if (statusRes.ok) {
        const st = await statusRes.json();
        setApiOnline(Boolean(st.apiOnline));
      }
      setUnlocked(true);
      return true;
    } catch {
      setAuthError('Could not connect to admin API.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (q && !`${o.reference} ${o.phone} ${o.bundleTitle}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.totalPaid, 0),
    [orders]
  );
  const deliveredCount = useMemo(
    () => orders.filter((o) => o.status === 'DELIVERED').length,
    [orders]
  );
  const agentOrders = useMemo(
    () => orders.filter((o) => o.tier === 'agent'),
    [orders]
  );

  if (!unlocked) {
    return (
      <div className="min-h-svh bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_55%,#F3F6FA_100%)] text-[#071B3A] flex items-center justify-center px-4 py-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadConsoleData(pin);
          }}
          className="w-full max-w-sm rounded-[28px] bg-white/95 backdrop-blur-xl border border-slate-200/80 shadow-[0_24px_64px_rgba(7,27,58,0.12)] p-7 space-y-5"
        >
          <div className="flex items-center justify-between gap-3">
            <Image
              src="/logo.png"
              alt="XpressDataGH"
              width={136}
              height={38}
              className="h-9 w-auto object-contain"
            />
            <span className="w-9 h-9 rounded-xl bg-[#071B3A] text-[#00D9FF] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </span>
          </div>

          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#071B3A]">
              Admin Command Center
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your admin PIN to manage live orders, stock wallet, and pricing.
            </p>
          </div>

          <div>
            <label htmlFor="adminPin" className="block text-xs font-bold text-slate-600 mb-1.5">
              Admin PIN
            </label>
            <input
              id="adminPin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className="w-full h-11 px-4 rounded-2xl bg-[#F3F6FA] border border-slate-200 text-sm font-mono slashed-zero"
              required
            />
          </div>

          {authError && (
            <div className="flex items-center gap-2 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-full bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap shadow-md shadow-[#1677FF]/25 transition-colors"
          >
            {loading ? 'Unlocking...' : 'Unlock Console'}
          </button>
        </form>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length },
    { id: 'pricing', label: 'Stock & Pricing', icon: Wallet },
    { id: 'agents', label: 'Agents', icon: Users, count: agentOrders.length },
    { id: 'payouts', label: 'Payouts', icon: DollarSign, count: 0 },
  ];
  return (
    <div className="min-h-svh bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_45%,#F3F6FA_100%)] text-[#071B3A] overflow-x-hidden">
      {/* Executive Top Bar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Image
              src="/logo.png"
              alt="XpressDataGH"
              width={130}
              height={36}
              className="h-8 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block border-l border-slate-200 pl-3">
              <p className="text-xs font-extrabold text-[#071B3A]">Admin Portal</p>
              <p className="text-[11px] text-slate-500">Live Operations</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold whitespace-nowrap ${
                apiOnline
                  ? 'bg-[#16A34A]/10 border-[#16A34A]/25 text-[#15803D]'
                  : 'bg-slate-100 border-slate-200 text-slate-600'
              }`}
            >
              <Activity className="w-3 h-3" />
              {apiOnline ? 'Bundle Server Online' : 'API Standby'}
            </span>
            <button
              type="button"
              onClick={() => void loadConsoleData(pin)}
              disabled={loading}
              aria-label="Refresh admin data"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 border border-slate-200 text-xs font-bold text-[#071B3A] whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#1677FF] ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/buy"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
            >
              Store
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
        </div>

        {/* Mobile Segmented Nav */}
        <div className="lg:hidden border-t border-slate-200/70 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[linear-gradient(135deg,#1677FF_0%,#00B4FF_100%)] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20' : 'bg-slate-100'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="hidden lg:flex lg:col-span-3 flex-col gap-1 rounded-[24px] bg-white/95 border border-slate-200/80 shadow-xs p-3 sticky top-20">
          <p className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
            Admin Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-[linear-gradient(135deg,#1677FF_0%,#00B4FF_100%)] text-white shadow-sm shadow-[#1677FF]/25'
                    : 'text-[#071B3A]/75 hover:bg-[#00D9FF]/12 hover:text-[#145DA0]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-[#1677FF]/70'}`} />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 min-w-0 space-y-5">
          {activeTab === 'overview' && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="rounded-2xl bg-[linear-gradient(135deg,#071B3A_0%,#145DA0_58%,#1677FF_100%)] border border-[#00D9FF]/40 text-white p-4 shadow-md shadow-[#1677FF]/20">
                  <p className="text-[11px] font-bold uppercase text-[#BAE6FD]">Stock API Wallet</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{formatGHS(stockBalance)}</p>
                  <p className="text-[11px] text-[#00D9FF] mt-1 font-semibold">Bundle Server</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#1677FF_0%,#00A6FF_100%)] text-white p-4 shadow-md shadow-[#1677FF]/20">
                  <p className="text-[11px] font-bold uppercase text-white/85">Total Orders</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{orders.length}</p>
                  <p className="text-[11px] text-white/85 mt-1 font-semibold">{deliveredCount} delivered</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#10B981_100%)] text-white p-4 shadow-md shadow-emerald-600/20">
                  <p className="text-[11px] font-bold uppercase text-white/85">Gross Revenue</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{formatGHS(totalRevenue)}</p>
                  <p className="text-[11px] text-white/85 mt-1 font-semibold">Paystack &amp; Wallet</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#F59E0B_0%,#FFCC00_100%)] text-[#071B3A] p-4 shadow-md shadow-amber-500/20">
                  <p className="text-[11px] font-bold uppercase text-[#071B3A]/80">Agent Orders</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{agentOrders.length}</p>
                  <p className="text-[11px] text-[#071B3A]/80 mt-1 font-bold">Reseller channel</p>
                </div>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#071B3A]">Recent Live Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#1677FF] hover:underline whitespace-nowrap"
                  >
                    View All
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-2.5">Reference</th>
                        <th className="px-4 py-2.5">Recipient</th>
                        <th className="px-4 py-2.5">Bundle</th>
                        <th className="px-4 py-2.5">Tier</th>
                        <th className="px-4 py-2.5">Paid</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                            No orders recorded yet.
                          </td>
                        </tr>
                      ) : (
                        orders.slice(0, 10).map((o) => (
                          <tr key={o.reference} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono font-semibold slashed-zero">{o.reference}</td>
                            <td className="px-4 py-3 font-mono slashed-zero">{o.phone}</td>
                            <td className="px-4 py-3 font-bold">{o.bundleTitle}</td>
                            <td className="px-4 py-3 capitalize">{o.tier}</td>
                            <td className="px-4 py-3 font-bold slashed-zero">{formatGHS(o.totalPaid)}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${STATUS_STYLE[o.status] || ''}`}>
                                {o.status}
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

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px] max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search phone or reference..."
                    className="w-full h-9 pl-8 pr-3 rounded-full bg-white border border-slate-200 text-xs"
                  />
                </div>
                {(['all', 'DELIVERED', 'PROCESSING', 'ON HOLD', 'REFUNDED'] as OrderFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOrderFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border ${
                      orderFilter === f
                        ? 'bg-[#071B3A] text-white border-[#071B3A]'
                        : 'bg-white border-slate-200 text-slate-600'
                    }`}
                  >
                    {f === 'all' ? 'All' : f}
                  </button>
                ))}
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-2.5">Ref</th>
                        <th className="px-4 py-2.5">Recipient</th>
                        <th className="px-4 py-2.5">Bundle</th>
                        <th className="px-4 py-2.5">Method</th>
                        <th className="px-4 py-2.5">Paid</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                            No matching orders.
                          </td>
                        </tr>
                      ) : (
                        filteredOrders.map((o) => (
                          <tr key={o.reference}>
                            <td className="px-4 py-3 font-mono font-semibold slashed-zero">{o.reference}</td>
                            <td className="px-4 py-3 font-mono slashed-zero">{o.phone}</td>
                            <td className="px-4 py-3 font-bold">{o.bundleTitle}</td>
                            <td className="px-4 py-3 uppercase text-[11px]">{o.method}</td>
                            <td className="px-4 py-3 font-bold slashed-zero">{formatGHS(o.totalPaid)}</td>
                            <td className="px-4 py-3">
                              <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${STATUS_STYLE[o.status] || ''}`}>
                                {o.status}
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

          {activeTab === 'pricing' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#071B3A]">Storefront &amp; Agent Pricing</h2>
                  <p className="text-xs text-slate-500">Active catalog prices across MTN, Telecel, and AirtelTigo.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#071B3A] text-[#00D9FF] text-xs font-bold slashed-zero">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Stock Balance: {formatGHS(stockBalance)}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2">Network</th>
                      <th className="px-3 py-2">Bundle</th>
                      <th className="px-3 py-2">Storefront</th>
                      <th className="px-3 py-2">Agent Cost</th>
                      <th className="px-3 py-2">Margin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {BUNDLES.filter((b) => b.category === 'non_expiry_data').map((b) => (
                      <tr key={b.id}>
                        <td className="px-3 py-2.5 font-bold">{b.networkLabel}</td>
                        <td className="px-3 py-2.5">{b.volumeLabel}</td>
                        <td className="px-3 py-2.5 font-bold slashed-zero">{formatGHS(b.retailPrice)}</td>
                        <td className="px-3 py-2.5 text-[#1677FF] font-bold slashed-zero">{formatGHS(b.agentPrice)}</td>
                        <td className="px-3 py-2.5 text-[#16A34A] font-bold slashed-zero">+{formatGHS(b.retailPrice - b.agentPrice)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'agents' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
              <h2 className="text-base font-extrabold text-[#071B3A]">Agent Channel Activity</h2>
              <p className="text-xs text-slate-500">
                {agentOrders.length} agent order{agentOrders.length === 1 ? '' : 's'} recorded.
              </p>
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 flex items-center gap-3 text-xs text-slate-500">
              <Clock className="w-4 h-4 text-[#1677FF] shrink-0" />
              <span>No pending agent payout requests.</span>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}