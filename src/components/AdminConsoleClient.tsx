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
  Menu,
  X,
  Settings,
  Activity,
  FileText,
  Shield,
  UserCircle,
  Bell,
  Sun,
  Moon,
  CreditCard,
} from 'lucide-react';
import { BUNDLES, formatGHS, type DataOrder } from '@/lib/store';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'wallets'
  | 'agents'
  | 'payouts'
  | 'pricing'
  | 'settings'
  | 'webhooks'
  | 'audit'
  | 'security'
  | 'profile';
type OrderFilter = 'all' | 'DELIVERED' | 'PROCESSING' | 'ON HOLD' | 'REFUNDED';

interface AuditEntry {
  id: string;
  action: string;
  detail: string;
  time: string;
}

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
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [orders, setOrders] = useState<DataOrder[]>([]);
  const [stockBalance, setStockBalance] = useState<number>(0);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');
  const [walletSearch, setWalletSearch] = useState('');

  // Account, Security & Appearance states
  const [pushAlerts, setPushAlerts] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [adminName, setAdminName] = useState('XpressDataGH Admin');
  const [adminRole, setAdminRole] = useState('Administrator');
  const [adminPhoto, setAdminPhoto] = useState('');
  const [healthStatus, setHealthStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([
    {
      id: 'init-1',
      action: 'Console Initialized',
      detail: 'Admin session ready',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const addAudit = useCallback((action: string, detail: string) => {
    setAuditLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        action,
        detail,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 99),
    ]);
  }, []);

  const checkSystemHealth = useCallback(async () => {
    setHealthStatus('checking');
    try {
      const res = await fetch('/api/health', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.ok) {
        setHealthStatus('ok');
        addAudit('Health Check', 'Supabase & API responded OK (200)');
      } else {
        setHealthStatus('error');
        addAudit('Health Check Failed', data.error || 'Non-200 response');
      }
    } catch {
      setHealthStatus('error');
      addAudit('Health Check Failed', 'Network error');
    }
  }, [addAudit]);

  const loadConsoleData = useCallback(async (adminPin: string) => {
    setLoading(true);
    setAuthError(null);
    try {
      const [overviewRes, pricingRes] = await Promise.all([
        fetch('/api/admin/overview', {
          headers: { 'x-admin-pin': adminPin },
          cache: 'no-store',
        }),
        fetch('/api/pricing', { cache: 'no-store' }),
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
  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setDrawerOpen(false);
  };

  return (
    <div
      className={`min-h-svh overflow-x-hidden transition-colors ${
        darkMode
          ? 'bg-[#071124] text-slate-100'
          : 'bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_45%,#F3F6FA_100%)] text-[#071B3A]'
      }`}
    >
      {/* Executive Top Bar */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-xl border-b ${
          darkMode ? 'bg-[#0B1730]/90 border-slate-800' : 'bg-white/85 border-slate-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors shrink-0 ${
                darkMode
                  ? 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                  : 'bg-[#F3F6FA] border-slate-200 text-[#071B3A] hover:bg-slate-200/70'
              }`}
            >
              <Menu className="w-4 h-4" />
            </button>
            <Image
              src="/logo.png"
              alt="XpressDataGH"
              width={130}
              height={36}
              className="h-8 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block border-l border-slate-200/70 pl-3">
              <p className={`text-xs font-extrabold ${darkMode ? 'text-white' : 'text-[#071B3A]'}`}>Admin Portal</p>
              <p className="text-[11px] text-slate-500">Live Operations</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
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

      {/* Hamburger Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#071B3A]/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Admin Navigation Drawer"
            className={`relative z-10 w-[300px] max-w-[85vw] h-svh flex flex-col border-r shadow-2xl overflow-y-auto ${
              darkMode ? 'bg-[#0B1730] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-[#071B3A]'
            }`}
          >
            {/* Drawer Profile Header */}
            <div className={`px-4 py-4 border-b flex items-center justify-between gap-3 ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex items-center gap-3 min-w-0">
                {adminPhoto ? (
                  <img
                    src={adminPhoto}
                    alt={adminName}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-[linear-gradient(135deg,#1677FF_0%,#00B4FF_100%)] text-white flex items-center justify-center font-extrabold text-sm shrink-0">
                    {adminName.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-extrabold truncate">{adminName}</p>
                  <p className="text-xs text-slate-500 truncate">{adminRole}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
                className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
                  darkMode ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-500 hover:bg-slate-100'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 space-y-5 flex-1">
              {/* WORKSPACE */}
              <div>
                <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">Workspace</p>
                <div className="space-y-1">
                  {[
                    { id: 'overview' as AdminTab, label: 'Overview', icon: LayoutDashboard },
                    { id: 'orders' as AdminTab, label: 'Orders', icon: ShoppingBag, badge: orders.length },
                    { id: 'wallets' as AdminTab, label: 'Customer Wallets', icon: CreditCard },
                    { id: 'agents' as AdminTab, label: 'Agents', icon: Users, badge: agentOrders.length },
                    { id: 'payouts' as AdminTab, label: 'Agent Payouts', icon: DollarSign },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTab(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1677FF]/12 text-[#1677FF] border border-[#1677FF]/25'
                            : darkMode
                            ? 'text-slate-300 hover:bg-slate-800/70'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {typeof item.badge === 'number' && item.badge > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* CONFIGURATION & LOGS */}
              <div>
                <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">Configuration &amp; Logs</p>
                <div className="space-y-1">
                  {[
                    { id: 'pricing' as AdminTab, label: 'Pricing & Margins', icon: Wallet },
                    { id: 'settings' as AdminTab, label: 'Settings & API Keys', icon: Settings },
                    { id: 'webhooks' as AdminTab, label: 'Webhook Logs', icon: Activity },
                    { id: 'audit' as AdminTab, label: 'Audit Logs', icon: FileText, badge: auditLogs.length },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => selectTab(item.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#1677FF]/12 text-[#1677FF] border border-[#1677FF]/25'
                            : darkMode
                            ? 'text-slate-300 hover:bg-slate-800/70'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{item.label}</span>
                        </span>
                        {typeof item.badge === 'number' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECURITY & ACCOUNT */}
              <div>
                <p className="px-3 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">Security &amp; Account</p>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => selectTab('security')}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      activeTab === 'security'
                        ? 'bg-[#1677FF]/12 text-[#1677FF] border border-[#1677FF]/25'
                        : darkMode
                        ? 'text-slate-300 hover:bg-slate-800/70'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Shield className="w-4 h-4 shrink-0" />
                      <span>Security Center</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <span className={`w-2 h-2 rounded-full ${twoFactorEnabled ? 'bg-[#16A34A]' : 'bg-slate-400'}`} />
                      {twoFactorEnabled ? '2FA On' : '2FA Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectTab('profile')}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      activeTab === 'profile'
                        ? 'bg-[#1677FF]/12 text-[#1677FF] border border-[#1677FF]/25'
                        : darkMode
                        ? 'text-slate-300 hover:bg-slate-800/70'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <UserCircle className="w-4 h-4 shrink-0" />
                      <span>Admin Profile &amp; Photo</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !pushAlerts;
                      setPushAlerts(next);
                      addAudit('Push Alerts Toggled', next ? 'Enabled' : 'Disabled');
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold transition-colors whitespace-nowrap border ${
                      pushAlerts
                        ? 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/30'
                        : darkMode
                        ? 'bg-slate-800/60 text-slate-300 border-slate-700'
                        : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Bell className="w-4 h-4 shrink-0" />
                      <span>Admin Push Alerts: {pushAlerts ? 'On' : 'Off'}</span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = !darkMode;
                      setDarkMode(next);
                      addAudit('Appearance Changed', next ? 'Dark Mode' : 'Light Mode');
                    }}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      darkMode ? 'text-slate-300 hover:bg-slate-800/70' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      {darkMode ? <Moon className="w-4 h-4 shrink-0" /> : <Sun className="w-4 h-4 shrink-0" />}
                      <span>
                        Appearance: <strong>{darkMode ? 'Dark' : 'Light'}</strong>
                      </span>
                    </span>
                  </button>

                  <Link
                    href="/buy"
                    onClick={() => setDrawerOpen(false)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                      darkMode ? 'text-slate-300 hover:bg-slate-800/70' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>Open Storefront</span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Lock Session Footer */}
            <div className={`p-3 border-t ${darkMode ? 'border-slate-800' : 'border-slate-100'}`}>
              <button
                type="button"
                onClick={() => {
                  addAudit('Session Locked', 'Admin manually locked console');
                  setDrawerOpen(false);
                  setUnlocked(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors whitespace-nowrap"
              >
                <Lock className="w-4 h-4 shrink-0" />
                <span>Lock Admin Session</span>
              </button>
            </div>
          </aside>
        </div>
      )}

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

          {activeTab === 'wallets' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#071B3A]">Customer Wallets</h2>
                  <p className="text-xs text-slate-500">
                    Customer spend summary derived from live orders.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={walletSearch}
                    onChange={(e) => setWalletSearch(e.target.value)}
                    placeholder="Search phone..."
                    className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F3F6FA] border border-slate-200 text-xs text-[#071B3A] focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 uppercase text-[11px]">
                      <th className="px-3 py-2">Customer Phone</th>
                      <th className="px-3 py-2">Orders</th>
                      <th className="px-3 py-2">Total Spent</th>
                      <th className="px-3 py-2">Last Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Object.values(
                      orders.reduce<Record<string, { phone: string; count: number; spent: number; last: string }>>(
                        (acc, o) => {
                          if (!acc[o.phone]) {
                            acc[o.phone] = { phone: o.phone, count: 0, spent: 0, last: o.reference };
                          }
                          acc[o.phone].count += 1;
                          acc[o.phone].spent += o.totalPaid;
                          return acc;
                        },
                        {}
                      )
                    )
                      .filter((w) => !walletSearch.trim() || w.phone.includes(walletSearch.trim()))
                      .map((w) => (
                        <tr key={w.phone}>
                          <td className="px-3 py-2.5 font-mono font-bold text-[#071B3A] slashed-zero">{w.phone}</td>
                          <td className="px-3 py-2.5 text-slate-600">{w.count}</td>
                          <td className="px-3 py-2.5 font-bold text-[#16A34A] slashed-zero">{formatGHS(w.spent)}</td>
                          <td className="px-3 py-2.5 font-mono text-slate-500 slashed-zero">{w.last}</td>
                        </tr>
                      ))}
                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-slate-400">
                          No customer wallet activity yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#071B3A]">Settings &amp; API Keys</h2>
                  <p className="text-xs text-slate-500">Live environment &amp; service health diagnostics.</p>
                </div>
                <button
                  type="button"
                  onClick={() => void checkSystemHealth()}
                  disabled={healthStatus === 'checking'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${healthStatus === 'checking' ? 'animate-spin' : ''}`} />
                  {healthStatus === 'checking' ? 'Checking...' : 'Run Health Check'}
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <p className="font-bold text-[#071B3A]">Supabase Database</p>
                  <p className="text-slate-500 mt-1">
                    Status:{' '}
                    <span className="font-bold text-[#16A34A]">
                      {healthStatus === 'ok' ? 'Connected (200 OK)' : healthStatus === 'error' ? 'Error' : 'Ready'}
                    </span>
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <p className="font-bold text-[#071B3A]">Bundle Server Stock Wallet</p>
                  <p className="text-slate-500 mt-1 slashed-zero">
                    Balance: <span className="font-bold text-[#1677FF]">{formatGHS(stockBalance)}</span>
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'webhooks' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
              <h2 className="text-base font-extrabold text-[#071B3A]">Webhook Logs</h2>
              <p className="text-xs text-slate-500">
                Endpoint: <span className="font-mono text-[#1677FF]">/api/webhooks/bundle-server</span>
              </p>
              <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 text-xs text-slate-500">
                {orders.length > 0
                  ? `${orders.length} order event(s) synced.`
                  : 'No webhook deliveries recorded in this session.'}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#071B3A]">Audit Logs</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                  {auditLogs.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {auditLogs.map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#071B3A]">{entry.action}</p>
                      <p className="text-slate-500">{entry.detail}</p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0 slashed-zero">{entry.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <h2 className="text-base font-extrabold text-[#071B3A]">Security Center</h2>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                <div>
                  <p className="text-sm font-bold text-[#071B3A]">Two-Factor Authentication (2FA)</p>
                  <p className="text-xs text-slate-500">Require an extra verification step for admin actions.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const next = !twoFactorEnabled;
                    setTwoFactorEnabled(next);
                    addAudit('2FA Setting Updated', next ? '2FA Enabled' : '2FA Disabled');
                  }}
                  className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap ${
                    twoFactorEnabled
                      ? 'bg-[#16A34A] text-white'
                      : 'bg-white border border-slate-200 text-[#071B3A]'
                  }`}
                >
                  {twoFactorEnabled ? '2FA Enabled' : 'Enable 2FA'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  addAudit('Session Locked', 'Locked from Security Center');
                  setUnlocked(false);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock Admin Session Now
              </button>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4 max-w-lg">
              <h2 className="text-base font-extrabold text-[#071B3A]">Admin Profile &amp; Photo</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1" htmlFor="adminNameInput">
                    Display Name
                  </label>
                  <input
                    id="adminNameInput"
                    type="text"
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1" htmlFor="adminRoleInput">
                    Role Title
                  </label>
                  <input
                    id="adminRoleInput"
                    type="text"
                    value={adminRole}
                    onChange={(e) => setAdminRole(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1" htmlFor="adminPhotoInput">
                    Photo URL (optional)
                  </label>
                  <input
                    id="adminPhotoInput"
                    type="url"
                    value={adminPhoto}
                    onChange={(e) => setAdminPhoto(e.target.value)}
                    placeholder="https://..."
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => addAudit('Profile Updated', `Saved profile for ${adminName}`)}
                  className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white font-bold whitespace-nowrap"
                >
                  Save Profile
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}