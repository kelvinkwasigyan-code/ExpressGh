'use client';

import { useMemo, useState } from 'react';
import {
  LayoutDashboard,
  ShoppingBag,
  Wallet,
  Users,
  DollarSign,
  Sun,
  Moon,
  LogOut,
  Lock,
  Plus,
  Menu,
  X,
} from 'lucide-react';
import { formatGHS } from '@/lib/store';

type AdminTab = 'overview' | 'orders' | 'wallets' | 'resellers' | 'payouts';
type OrderStatus = 'delivered' | 'processing' | 'failed';
type OrderFilter = 'all' | OrderStatus;

interface AdminOrder {
  ref: string;
  phone: string;
  network: string;
  gb: number;
  source: string;
  amount: number;
  profit: number;
  status: OrderStatus;
}

interface AdminPayout {
  id: string;
  reseller: string;
  momo: string;
  amount: number;
  status: 'pending' | 'paid';
}

const INITIAL_ORDERS: AdminOrder[] = [];

const INITIAL_WALLETS: {
  name: string;
  phone: string;
  balance: number;
  deposited: number;
  spent: number;
}[] = [];

const INITIAL_RESELLERS: {
  name: string;
  username: string;
  todayOrders: number;
  todayRevenue: number;
  balance: number;
  earnedProfit: number;
  adminProfit: number;
  totalOrders: number;
}[] = [];

const INITIAL_PAYOUTS: AdminPayout[] = [];

export function AdminConsoleClient() {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('1234');
  const [dark, setDark] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [payouts, setPayouts] = useState<AdminPayout[]>(INITIAL_PAYOUTS);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  }

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return INITIAL_ORDERS.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (q && !`${o.ref} ${o.phone} ${o.network} ${o.source}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [orderFilter, orderSearch]);

  const sortedResellers = useMemo(
    () => [...INITIAL_RESELLERS].sort((a, b) => b.todayOrders - a.todayOrders || b.todayRevenue - a.todayRevenue),
    []
  );

  const pendingPayoutCount = payouts.filter((p) => p.status === 'pending').length;
  const totalGbToday = INITIAL_ORDERS.reduce((s, o) => s + o.gb, 0);
  const totalRev = INITIAL_ORDERS.reduce((s, o) => s + o.amount, 0);
  const totalProfit = INITIAL_ORDERS.reduce((s, o) => s + o.profit, 0);
  const deliveredCount = INITIAL_ORDERS.filter((o) => o.status === 'delivered').length;

  const surface = dark
    ? 'bg-[#071B3A] text-slate-100'
    : 'bg-[#F3F6FA] text-[#071B3A]';
  const card = dark
    ? 'bg-[#0B234A] border-[#145DA0]/45'
    : 'bg-white border-slate-200/80 shadow-xs';
  const muted = dark ? 'text-slate-300' : 'text-slate-500';
  const subSurface = dark ? 'bg-[#06152E] border-[#145DA0]/40' : 'bg-[#F8FAFC] border-slate-200';

  if (!unlocked) {
    return (
      <div className={`min-h-svh flex items-center justify-center px-4 py-10 ${surface}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!pin.trim()) return;
            setUnlocked(true);
            showToast('Signed in to XpressDataGH Admin Console');
          }}
          className={`w-full max-w-sm rounded-[24px] border p-6 sm:p-7 space-y-5 ${card}`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[linear-gradient(135deg,#1677FF_0%,#00D9FF_100%)] text-white flex items-center justify-center font-extrabold shadow-md">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold">XpressDataGH Console</h1>
              <p className={`text-xs ${muted}`}>Admin Command Center</p>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className={`block text-xs font-semibold ${muted}`} htmlFor="adminPin">
              Admin PIN
            </label>
            <input
              id="adminPin"
              type="password"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
              className={`w-full h-11 px-3.5 rounded-xl border text-sm font-mono slashed-zero ${subSurface}`}
              required
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap transition-colors"
          >
            Unlock Console
          </button>
        </form>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number; danger?: boolean }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: INITIAL_ORDERS.length },
    { id: 'wallets', label: 'Wallets', icon: Wallet, badge: INITIAL_WALLETS.length },
    { id: 'resellers', label: 'Agents', icon: Users, badge: INITIAL_RESELLERS.length },
    { id: 'payouts', label: 'Payouts', icon: DollarSign, badge: pendingPayoutCount, danger: pendingPayoutCount > 0 },
  ];

  return (
    <div className={`min-h-svh overflow-x-hidden ${surface}`}>
      {/* Top Bar */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-xl ${dark ? 'bg-[#071B3A]/90 border-[#145DA0]/40' : 'bg-white/90 border-slate-200'}`}>
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[linear-gradient(135deg,#1677FF_0%,#00D9FF_100%)] text-white flex items-center justify-center text-xs font-extrabold shrink-0">
              XD
            </div>
            <div className="min-w-0">
              <p className="text-sm font-extrabold truncate">Admin Console</p>
              <p className={`text-[11px] truncate hidden sm:block ${muted}`}>Operations &amp; Agent Command Center</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#16A34A]/15 border border-[#16A34A]/35 text-[#16A34A] text-[11px] font-bold whitespace-nowrap">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              System Online
            </span>
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap ${subSurface}`}
            >
              {dark ? <Sun className="w-3.5 h-3.5 text-[#FFCC00]" /> : <Moon className="w-3.5 h-3.5 text-[#1677FF]" />}
              {dark ? 'Light' : 'Dark'}
            </button>
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className={`hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap ${subSurface}`}
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Admin Menu"
              aria-expanded={mobileMenuOpen}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#071B3A] text-white text-xs font-bold whitespace-nowrap"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              Menu
            </button>
          </div>
        </div>

        {/* Mobile Hamburger Drawer */}
        {mobileMenuOpen && (
          <div className={`lg:hidden border-t px-4 py-3 space-y-3 ${dark ? 'bg-[#071B3A] border-[#145DA0]/40' : 'bg-white border-slate-200'}`}>
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[linear-gradient(135deg,#1677FF_0%,#00B4FF_100%)] text-white'
                        : `${subSurface} ${muted}`
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && (
                      <span className="px-1.5 py-0.5 rounded-full bg-black/10 text-[10px] font-extrabold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/20">
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap ${subSurface}`}
              >
                {dark ? <Sun className="w-3.5 h-3.5 text-[#FFCC00]" /> : <Moon className="w-3.5 h-3.5 text-[#1677FF]" />}
                {dark ? 'Light Mode' : 'Dark Mode'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setUnlocked(false);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500/10 text-rose-500 text-xs font-bold whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Segmented Tab Bar */}
      <div className="max-w-7xl mx-auto px-4 pt-4">
        <div className={`inline-flex items-center gap-1 p-1 rounded-2xl border max-w-full overflow-x-auto ${card}`}>
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1677FF] text-white'
                    : `${muted} hover:text-[#00D9FF]`
                }`}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      item.danger
                        ? 'bg-rose-500 text-white'
                        : active
                          ? 'bg-white/20 text-white'
                          : dark
                            ? 'bg-white/10 text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Workspace */}
      <div className="max-w-7xl mx-auto px-4 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className={`hidden lg:flex lg:col-span-3 flex-col gap-1 rounded-[20px] border p-3 sticky top-20 ${card}`}>
          <p className={`px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider ${muted}`}>Workspace</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  active ? 'bg-[#1677FF] text-white' : `${muted} hover:bg-white/5`
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
              </button>
            );
          })}
        </aside>

        <main className="lg:col-span-9 min-w-0 space-y-5">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[linear-gradient(135deg,#071B3A_0%,#145DA0_58%,#1677FF_100%)] border border-[#00D9FF]/35 text-white p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase text-[#BAE6FD]">Orders Today</p>
                  <p className="text-2xl font-extrabold mt-1 slashed-zero">{INITIAL_ORDERS.length}</p>
                  <p className="text-xs text-[#00D9FF] font-semibold mt-0.5">{deliveredCount} delivered</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#1677FF_0%,#00A6FF_100%)] text-white p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase text-white/85">GB Sold Today</p>
                  <p className="text-2xl font-extrabold mt-1 slashed-zero">{totalGbToday} GB</p>
                  <p className="text-xs mt-0.5 text-white/85">All-time: 0 GB</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#059669_0%,#10B981_100%)] text-white p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase text-white/85">Gross Revenue</p>
                  <p className="text-2xl font-extrabold mt-1 slashed-zero">{formatGHS(totalRev)}</p>
                  <p className="text-xs mt-0.5 text-white/85">Paystack &amp; MoMo</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#F59E0B_0%,#FFCC00_100%)] text-[#071B3A] p-4 shadow-sm">
                  <p className="text-[11px] font-bold uppercase text-[#071B3A]/80">Net Profit</p>
                  <p className="text-2xl font-extrabold mt-1 slashed-zero">+{formatGHS(totalProfit)}</p>
                  <p className="text-xs mt-0.5 text-[#071B3A]/80 font-semibold">After wholesale cost</p>
                </div>
              </div>

              <div className={`rounded-2xl border overflow-hidden ${card}`}>
                <div className="px-4 py-3 border-b border-inherit flex items-center justify-between">
                  <h2 className="text-sm font-extrabold">Recent Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#00D9FF] hover:underline whitespace-nowrap"
                  >
                    View All
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px] text-left text-xs">
                    <thead className={subSurface}>
                      <tr>
                        <th className="px-4 py-2.5">Ref</th>
                        <th className="px-4 py-2.5">Recipient</th>
                        <th className="px-4 py-2.5">Bundle</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-inherit">
                      {INITIAL_ORDERS.map((o) => (
                        <tr key={o.ref}>
                          <td className="px-4 py-3 font-mono slashed-zero">{o.ref}</td>
                          <td className="px-4 py-3 font-mono slashed-zero">{o.phone}</td>
                          <td className="px-4 py-3 font-bold">{o.network} {o.gb}GB</td>
                          <td className="px-4 py-3 slashed-zero">{formatGHS(o.amount)}</td>
                          <td className="px-4 py-3 capitalize font-bold">{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="Search phone or ref..."
                  className={`h-9 px-3 rounded-xl border text-xs w-full sm:w-64 ${subSurface}`}
                />
                {(['all', 'delivered', 'processing', 'failed'] as OrderFilter[]).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setOrderFilter(f)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize whitespace-nowrap border ${
                      orderFilter === f
                        ? 'bg-[#1677FF] text-white border-[#1677FF]'
                        : `${card} ${muted}`
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className={`rounded-2xl border overflow-hidden ${card}`}>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs">
                    <thead className={subSurface}>
                      <tr>
                        <th className="px-4 py-2.5">Ref</th>
                        <th className="px-4 py-2.5">Recipient</th>
                        <th className="px-4 py-2.5">Bundle</th>
                        <th className="px-4 py-2.5">Source</th>
                        <th className="px-4 py-2.5">Amount</th>
                        <th className="px-4 py-2.5">Profit</th>
                        <th className="px-4 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-inherit">
                      {filteredOrders.map((o) => (
                        <tr key={o.ref}>
                          <td className="px-4 py-3 font-mono slashed-zero">{o.ref}</td>
                          <td className="px-4 py-3 font-mono slashed-zero">{o.phone}</td>
                          <td className="px-4 py-3 font-bold">{o.network} {o.gb}GB</td>
                          <td className={`px-4 py-3 ${muted}`}>{o.source}</td>
                          <td className="px-4 py-3 slashed-zero">{formatGHS(o.amount)}</td>
                          <td className="px-4 py-3 font-bold text-[#22C55E] slashed-zero">+{formatGHS(o.profit)}</td>
                          <td className="px-4 py-3 capitalize font-bold">{o.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'wallets' && (
            <div className={`rounded-2xl border overflow-hidden ${card}`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className={subSurface}>
                    <tr>
                      <th className="px-4 py-2.5">Customer</th>
                      <th className="px-4 py-2.5">Phone</th>
                      <th className="px-4 py-2.5">Balance</th>
                      <th className="px-4 py-2.5">Deposited</th>
                      <th className="px-4 py-2.5">Spent</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-inherit">
                    {INITIAL_WALLETS.map((w) => (
                      <tr key={w.phone}>
                        <td className="px-4 py-3 font-bold">{w.name}</td>
                        <td className="px-4 py-3 font-mono slashed-zero">{w.phone}</td>
                        <td className="px-4 py-3 font-bold text-[#00D9FF] slashed-zero">{formatGHS(w.balance)}</td>
                        <td className="px-4 py-3 slashed-zero">{formatGHS(w.deposited)}</td>
                        <td className="px-4 py-3 slashed-zero">{formatGHS(w.spent)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'resellers' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold">Agents (Top Today First)</h2>
                <button
                  type="button"
                  onClick={() => showToast('Agent creation endpoint ready')}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  New Agent
                </button>
              </div>
              {sortedResellers.map((r) => (
                <div key={r.username} className={`rounded-2xl border p-4 space-y-3 ${card}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <strong className="text-sm">{r.name}</strong>
                      <span className={`text-xs font-mono ${muted}`}>@{r.username}</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#16A34A]/15 text-[#22C55E] text-[11px] font-bold slashed-zero">
                        Today: {r.todayOrders} ({formatGHS(r.todayRevenue)})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => showToast(`Funded stock wallet for @${r.username}`)}
                      className="px-3.5 py-1.5 rounded-full bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap"
                    >
                      Fund Stock
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[10px] font-bold uppercase ${muted}`}>Stock Wallet</p>
                      <p className="text-sm font-extrabold text-[#00D9FF] slashed-zero">{formatGHS(r.balance)}</p>
                    </div>
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[10px] font-bold uppercase ${muted}`}>Earned Profit</p>
                      <p className="text-sm font-extrabold text-[#FFCC00] slashed-zero">{formatGHS(r.earnedProfit)}</p>
                    </div>
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[10px] font-bold uppercase ${muted}`}>Admin Profit</p>
                      <p className="text-sm font-extrabold text-[#22C55E] slashed-zero">+{formatGHS(r.adminProfit)}</p>
                    </div>
                    <div className={`rounded-xl border p-3 ${subSurface}`}>
                      <p className={`text-[10px] font-bold uppercase ${muted}`}>All-Time Orders</p>
                      <p className="text-sm font-extrabold slashed-zero">{r.totalOrders}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className={`rounded-2xl border overflow-hidden ${card}`}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className={subSurface}>
                    <tr>
                      <th className="px-4 py-2.5">Payout ID</th>
                      <th className="px-4 py-2.5">Reseller</th>
                      <th className="px-4 py-2.5">MoMo Number</th>
                      <th className="px-4 py-2.5">Amount</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-inherit">
                    {payouts.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono slashed-zero">{p.id}</td>
                        <td className="px-4 py-3 font-bold">{p.reseller}</td>
                        <td className="px-4 py-3 font-mono slashed-zero">{p.momo}</td>
                        <td className="px-4 py-3 slashed-zero">{formatGHS(p.amount)}</td>
                        <td className="px-4 py-3 capitalize font-bold">{p.status}</td>
                        <td className="px-4 py-3">
                          {p.status === 'pending' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setPayouts((prev) =>
                                  prev.map((item) => (item.id === p.id ? { ...item, status: 'paid' } : item))
                                );
                                showToast(`Marked ${p.id} as paid`);
                              }}
                              className="px-3 py-1 rounded-full bg-[#1677FF] text-white text-[11px] font-bold whitespace-nowrap"
                            >
                              Mark Paid
                            </button>
                          ) : (
                            <span className={muted}>Completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {toastMsg && (
        <div className="fixed right-4 bottom-4 z-50 rounded-xl bg-[#071B3A] text-white border border-[#00D9FF]/40 px-4 py-2.5 text-xs font-bold shadow-lg">
          {toastMsg}
        </div>
      )}
    </div>
  );
}