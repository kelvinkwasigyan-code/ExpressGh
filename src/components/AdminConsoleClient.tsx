'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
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
  Eye,
  EyeOff,
} from 'lucide-react';
import { BUNDLES, formatGHS, type DataOrder } from '@/lib/store';
import { createClient as createBrowserSupabase } from '@/lib/supabase/client';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'agents'
  | 'payouts'
  | 'pricing'
  | 'communications'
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
  const [pin, setPin] = useState('');
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmNewPwd, setConfirmNewPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);
  const [showLoginPwd, setShowLoginPwd] = useState(false);
  const [showPricingPwd, setShowPricingPwd] = useState(false);
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [overviewRange, setOverviewRange] = useState<'today' | '7d' | '30d' | 'all'>('all');
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [dispatchBundleId, setDispatchBundleId] = useState(BUNDLES[0]?.id || 'mtn-1gb');
  const [dispatchPhone, setDispatchPhone] = useState('');
  const [dispatchReason, setDispatchReason] = useState('');
  const [dispatching, setDispatching] = useState(false);

  useEffect(() => {
    if (!drawerOpen && !dispatchModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawerOpen, dispatchModalOpen]);
  const [orders, setOrders] = useState<DataOrder[]>([]);
  const [stockBalance, setStockBalance] = useState<number>(0);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<OrderFilter>('all');

  // Account, Security & Appearance states
  const [pushAlerts, setPushAlerts] = useState(true);
  const [darkMode, setDarkMode] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [adminName, setAdminName] = useState('XpressDataGH Admin');
  const [adminRole, setAdminRole] = useState('Administrator');
  const [adminPhoto, setAdminPhoto] = useState('');
  const [healthStatus, setHealthStatus] = useState<'idle' | 'checking' | 'ok' | 'error'>('idle');
  const [pricingUnlocked, setPricingUnlocked] = useState(false);
  const [showPricingPinPrompt, setShowPricingPinPrompt] = useState(false);
  const [pricingPinInput, setPricingPinInput] = useState('');
  const [pricingPinError, setPricingPinError] = useState<string | null>(null);
  const [customPrices, setCustomPrices] = useState<Record<string, { retailPrice: number; agentPrice: number; isActive?: boolean }>>(() =>
    Object.fromEntries(BUNDLES.map((b) => [b.id, { retailPrice: b.retailPrice, agentPrice: b.agentPrice, isActive: true }]))
  );
  const [priceDrafts, setPriceDrafts] = useState<Record<string, { retailPrice: string; agentPrice: string }>>(() =>
    Object.fromEntries(BUNDLES.map((b) => [b.id, { retailPrice: String(b.retailPrice), agentPrice: String(b.agentPrice) }]))
  );
  const [wholesaleCosts, setWholesaleCosts] = useState<Record<string, number>>({});
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [profiles, setProfiles] = useState<Array<{ id: string; email?: string; full_name?: string; phone?: string; role: string; wallet_balance: number }>>([]);
  const [withdrawals, setWithdrawals] = useState<Array<{ id: string; agent_email?: string; momo_number: string; amount: number; status: string; transfer_reference?: string }>>([]);
  const [promoCodes, setPromoCodes] = useState<Array<{ id: string; code: string; discount_percent: number; max_uses: number; uses_count: number; is_active: boolean }>>([]);
  const [dbWebhookLogs, setDbWebhookLogs] = useState<Array<{ id: string; provider: string; event_type: string; reference?: string; status: string; created_at: string }>>([]);
  const [dbAuditLogs, setDbAuditLogs] = useState<Array<{ id: string; actor_email?: string; action: string; target_id?: string; reason?: string; created_at: string }>>([]);
  const [userSearch, setUserSearch] = useState('');
  const [walletModalUser, setWalletModalUser] = useState<{ id: string; email?: string; wallet_balance: number } | null>(null);
  const [walletDelta, setWalletDelta] = useState('');
  const [walletReason, setWalletReason] = useState('');
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDiscount, setNewPromoDiscount] = useState('5');
  const [newPromoMaxUses, setNewPromoMaxUses] = useState('100');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('Scheduled maintenance in progress. Back shortly.');
  const [minDeposit, setMinDeposit] = useState('5');
  const [maxDeposit, setMaxDeposit] = useState('5000');
  const [minWithdrawal, setMinWithdrawal] = useState('20');
  const [passFeeToCustomer, setPassFeeToCustomer] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [bannerEnabled, setBannerEnabled] = useState(false);
  const [bannerMessage, setBannerMessage] = useState('');
  const [bannerType, setBannerType] = useState<'info' | 'warning'>('info');
  const [bannerLinkLabel, setBannerLinkLabel] = useState('');
  const [bannerLinkUrl, setBannerLinkUrl] = useState('');
  const [whatsappChannelUrl, setWhatsappChannelUrl] = useState('');
  const [supportLinkUrl, setSupportLinkUrl] = useState('');
  const [savingBanner, setSavingBanner] = useState(false);

  const [broadcastAudience, setBroadcastAudience] = useState<'all' | 'agents'>('all');
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastMessage, setBroadcastMessage] = useState('');
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [deliveryFeeds, setDeliveryFeeds] = useState<
    Array<{ network: string; label: string; status?: string; detail?: string; eta?: string; portalName?: string }>
  >([]);
  const [syncingDelivery, setSyncingDelivery] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string>('Admin Console Session');
  const [signingOutOthers, setSigningOutOthers] = useState(false);
  const [idleTimeoutMins, setIdleTimeoutMins] = useState<0 | 15 | 30 | 60>(30);
  const [highRiskPinRequired, setHighRiskPinRequired] = useState(true);
  const [securityEmailAlerts, setSecurityEmailAlerts] = useState(true);
  const [savingSecurity, setSavingSecurity] = useState(false);
  const [notifAlertEmail, setNotifAlertEmail] = useState('');
  const [notifWarningThreshold, setNotifWarningThreshold] = useState('150');
  const [notifCriticalThreshold, setNotifCriticalThreshold] = useState('50');
  const [notifLowBalState, setNotifLowBalState] = useState<'ok' | 'warning' | 'critical'>('ok');
  const [notifLogs, setNotifLogs] = useState<
    Array<{ id: string; event_type: string; recipient: string; subject: string; status: string; error_message?: string; created_at: string }>
  >([]);
  const [savingNotif, setSavingNotif] = useState(false);
  const [testingNotif, setTestingNotif] = useState(false);
  const [depositLogAmount, setDepositLogAmount] = useState('');
  const [telegramAlertsEnabled, setTelegramAlertsEnabled] = useState(true);
  const [togglingTelegram, setTogglingTelegram] = useState(false);
  const [testingTelegram, setTestingTelegram] = useState(false);
  const [savingKillswitch, setSavingKillswitch] = useState(false);
  const [killswitches, setKillswitches] = useState({
    all_services: false,
    mtn_data: false,
    telecel_data: false,
    at_data: false,
    mashup: false,
    airtime: false,
    result_checker: false,
    tv_subscription: true,
    restockLabel: 'Now Restocking...',
  });

  useEffect(() => {
    try {
      const sb = createBrowserSupabase();
      sb.auth.getUser().then(({ data }) => {
        if (data?.user?.email) setSessionEmail(data.user.email);
      });
    } catch {
      // ignore if anon env missing locally
    }
  }, []);

  useEffect(() => {
    if (!unlocked || idleTimeoutMins === 0) return;
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          window.sessionStorage.removeItem('xdg_admin_session_pwd');
        } catch {
          // ignore
        }
        setPin('');
        setUnlocked(false);
      }, idleTimeoutMins * 60 * 1000);
    };
    resetTimer();
    const events = ['mousemove', 'keydown', 'click', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [unlocked, idleTimeoutMins]);

  const showToast = useCallback((type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const confirmHighRiskAction = useCallback((): boolean => {
    if (!highRiskPinRequired && !twoFactorEnabled) return true;
    const entered = window.prompt('Security Verification: Enter Admin Password to confirm this high-risk action:');
    if (!entered || entered.trim() !== pin) {
      showToast('err', 'High-risk verification failed (invalid password)');
      return false;
    }
    return true;
  }, [highRiskPinRequired, twoFactorEnabled, pin, showToast]);

  const syncLiveDelivery = useCallback(async () => {
    setSyncingDelivery(true);
    try {
      const nets = [
        { code: 'YELLO', label: 'MTN' },
        { code: 'TELECEL', label: 'Telecel' },
        { code: 'AIRTELTIGO', label: 'AirtelTigo' },
      ];
      const [results, pricingRes] = await Promise.all([
        Promise.all(
          nets.map(async (n) => {
            const res = await fetch(`/api/delivery-status?network=${n.code}`, { cache: 'no-store' });
            const data = res.ok ? await res.json() : null;
            return {
              network: n.code,
              label: n.label,
              status: data?.status || 'UNKNOWN',
              detail: data?.detail || 'Checking Bundle Server...',
              eta: data?.eta || '—',
              portalName: data?.portalName || 'Bundle Server',
            };
          })
        ),
        fetch('/api/pricing', { cache: 'no-store' }).catch(() => null),
      ]);
      setDeliveryFeeds(results);
      if (pricingRes?.ok) {
        const pr = await pricingRes.json().catch(() => null);
        const liveBal = typeof pr?.stockWalletBalance === 'number' ? pr.stockWalletBalance : pr?.walletBalance;
        if (typeof liveBal === 'number') setStockBalance(liveBal);
      }
    } finally {
      setSyncingDelivery(false);
    }
  }, []);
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

  const loadConsoleData = useCallback(async (adminPin: string, isUnlock?: boolean) => {
    const cleanPwd = adminPin.trim();
    if (!cleanPwd) {
      setAuthError('Admin password is required.');
      setUnlocked(false);
      return false;
    }

    setLoading(true);
    setAuthError(null);
    try {
      const [overviewRes, pricingRes] = await Promise.all([
        fetch(`/api/admin/overview${isUnlock ? '?unlock=1' : ''}`, {
          headers: { 'x-admin-password': cleanPwd, 'x-admin-pin': cleanPwd },
          cache: 'no-store',
        }),
        fetch('/api/pricing', { cache: 'no-store' }),
      ]);

      if (!overviewRes.ok) {
        try {
          window.sessionStorage.removeItem('xdg_admin_session_pwd');
        } catch {
          // ignore
        }
        const errBody = await overviewRes.json().catch(() => ({}));
        setAuthError(
          overviewRes.status === 401 || overviewRes.status === 403
            ? 'Invalid admin password.'
            : String(errBody?.error || 'Failed to authenticate admin session.')
        );
        setUnlocked(false);
        return false;
      }

      let gotOverviewStock = false;
      if (overviewRes.ok) {
        const ov = await overviewRes.json();
        if (Array.isArray(ov.orders)) setOrders(ov.orders);
        if (Array.isArray(ov.profiles)) setProfiles(ov.profiles);
        if (Array.isArray(ov.withdrawals)) setWithdrawals(ov.withdrawals);
        if (Array.isArray(ov.promoCodes)) setPromoCodes(ov.promoCodes);
        if (Array.isArray(ov.webhookLogs)) setDbWebhookLogs(ov.webhookLogs);
        if (Array.isArray(ov.auditLogs)) setDbAuditLogs(ov.auditLogs);
        if (Array.isArray(ov.notificationLogs)) setNotifLogs(ov.notificationLogs);
        if (ov.notificationState) {
          if (ov.notificationState.adminAlertEmail) setNotifAlertEmail(String(ov.notificationState.adminAlertEmail));
          if (ov.notificationState.warningThreshold !== undefined) {
            setNotifWarningThreshold(String(ov.notificationState.warningThreshold));
          }
          if (ov.notificationState.criticalThreshold !== undefined) {
            setNotifCriticalThreshold(String(ov.notificationState.criticalThreshold));
          }
          if (
            ov.notificationState.lowBalanceAlertState === 'warning' ||
            ov.notificationState.lowBalanceAlertState === 'critical' ||
            ov.notificationState.lowBalanceAlertState === 'ok'
          ) {
            setNotifLowBalState(ov.notificationState.lowBalanceAlertState);
          }
        }
        if (Array.isArray(ov.catalogBundles) && ov.catalogBundles.length > 0) {
          const nextDrafts: Record<string, { retailPrice: string; agentPrice: string }> = {};
          setCustomPrices((prev) => {
            const next = { ...prev };
            for (const b of ov.catalogBundles) {
              const id = String(b.id);
              const r = Number(b.retailPrice ?? prev[id]?.retailPrice ?? 0);
              const a = Number(b.agentPrice ?? prev[id]?.agentPrice ?? 0);
              next[id] = {
                retailPrice: r,
                agentPrice: a,
                isActive: b.isActive !== false,
              };
              nextDrafts[id] = { retailPrice: String(r), agentPrice: String(a) };
            }
            return next;
          });
          setPriceDrafts((prev) => ({ ...prev, ...nextDrafts }));
        } else if (Array.isArray(ov.products) && ov.products.length > 0) {
          const nextDrafts: Record<string, { retailPrice: string; agentPrice: string }> = {};
          setCustomPrices((prev) => {
            const next = { ...prev };
            for (const p of ov.products) {
              const id = String(p.id);
              const r = Number(p.retail_price ?? prev[id]?.retailPrice ?? 0);
              const a = Number(p.agent_price ?? prev[id]?.agentPrice ?? 0);
              next[id] = {
                retailPrice: r,
                agentPrice: a,
                isActive: p.is_active !== false,
              };
              nextDrafts[id] = { retailPrice: String(r), agentPrice: String(a) };
            }
            return next;
          });
          setPriceDrafts((prev) => ({ ...prev, ...nextDrafts }));
        }
        if (Array.isArray(ov.platformSettings)) {
          const maint = ov.platformSettings.find((s: { key: string; value?: { enabled?: boolean } }) => s.key === 'maintenance');
          if (maint?.value) setMaintenanceMode(Boolean(maint.value.enabled));
          const tg = ov.platformSettings.find((s: { key: string; value?: { enabled?: boolean } }) => s.key === 'telegram_alerts');
          if (tg?.value && typeof tg.value.enabled === 'boolean') setTelegramAlertsEnabled(tg.value.enabled);
          const ksRow = ov.platformSettings.find((s: { key: string; value?: Record<string, unknown> }) => s.key === 'service_killswitches');
          if (ksRow?.value && typeof ksRow.value === 'object') {
            setKillswitches((prev) => ({
              ...prev,
              ...ksRow.value,
            }));
          }
          const sec = ov.platformSettings.find(
            (s: {
              key: string;
              value?: {
                idleTimeoutMins?: number;
                highRiskPinRequired?: boolean;
                securityEmailAlerts?: boolean;
                twoFactorEnabled?: boolean;
              };
            }) => s.key === 'security_policy'
          );
          if (sec?.value) {
            if ([0, 15, 30, 60].includes(Number(sec.value.idleTimeoutMins))) {
              setIdleTimeoutMins(Number(sec.value.idleTimeoutMins) as 0 | 15 | 30 | 60);
            }
            if (typeof sec.value.highRiskPinRequired === 'boolean') setHighRiskPinRequired(sec.value.highRiskPinRequired);
            if (typeof sec.value.securityEmailAlerts === 'boolean') setSecurityEmailAlerts(sec.value.securityEmailAlerts);
            if (typeof sec.value.twoFactorEnabled === 'boolean') setTwoFactorEnabled(sec.value.twoFactorEnabled);
          }
        }
        if (typeof ov.stockWalletBalance === 'number') {
          setStockBalance(ov.stockWalletBalance);
          gotOverviewStock = true;
        }
      }
      if (pricingRes.ok) {
        const pr = await pricingRes.json();
        const liveBal = typeof pr.stockWalletBalance === 'number' ? pr.stockWalletBalance : pr.walletBalance;
        if (!gotOverviewStock && typeof liveBal === 'number') setStockBalance(liveBal);
        const wsList = Array.isArray(pr.wholesaleBundles?.data)
          ? pr.wholesaleBundles.data
          : Array.isArray(pr.wholesaleBundles)
            ? pr.wholesaleBundles
            : [];
        if (wsList.length > 0) {
          const nextWs: Record<string, number> = {};
          for (const item of wsList as Record<string, unknown>[]) {
            const code = String(item.bundle_code || '').toUpperCase();
            const cost = Number(item.wholesale_price_ghs ?? item.price ?? 0);
            if (!code || !Number.isFinite(cost) || cost <= 0) continue;
            const match = BUNDLES.find((b) => b.bundleCode.toUpperCase() === code);
            if (match) nextWs[match.id] = cost;
          }
          setWholesaleCosts(nextWs);
        }
      }
      try {
        window.sessionStorage.setItem('xdg_admin_session_pwd', cleanPwd);
      } catch {
        // ignore storage errors
      }
      setPin(cleanPwd);
      setUnlocked(true);
      void syncLiveDelivery();
      return true;
    } catch {
      setAuthError('Could not connect to admin API.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem('xdg_admin_session_pwd');
      if (saved && saved.trim()) {
        void loadConsoleData(saved.trim(), false);
      }
    } catch {
      // ignore storage errors
    }
  }, [loadConsoleData]);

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

  const rangeOrders = useMemo(() => {
    if (overviewRange === 'all') return orders;
    const now = Date.now();
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return orders.filter((o) => {
      if (!o.createdAt) return false;
      if (overviewRange === 'today') return o.createdAt.startsWith(todayPrefix);
      const ageMs = now - new Date(o.createdAt).getTime();
      if (overviewRange === '7d') return ageMs <= 7 * 24 * 60 * 60 * 1000;
      if (overviewRange === '30d') return ageMs <= 30 * 24 * 60 * 60 * 1000;
      return true;
    });
  }, [orders, overviewRange]);

  const totalRevenue = useMemo(
    () => rangeOrders.reduce((sum, o) => sum + o.totalPaid, 0),
    [rangeOrders]
  );
  const deliveredCount = useMemo(
    () => rangeOrders.filter((o) => o.status === 'DELIVERED').length,
    [rangeOrders]
  );
  const gbSoldToday = useMemo(() => {
    return rangeOrders.reduce((sum, o) => {
      const match = o.volumeLabel?.match(/(\d+(?:\.\d+)?)\s*GB/i);
      return sum + (match ? Number(match[1]) : 0);
    }, 0);
  }, [rangeOrders]);
  const agentOrders = useMemo(
    () => rangeOrders.filter((o) => o.tier === 'agent'),
    [rangeOrders]
  );
  const { storefrontProfit, agentProfit } = useMemo(() => {
    let store = 0;
    let agent = 0;
    for (const o of rangeOrders) {
      if (o.status === 'REFUNDED') continue;
      const ws = wholesaleCosts[o.bundleId] ?? 0;
      if (ws <= 0) continue;
      const profit = o.unitPrice - ws;
      if (o.tier === 'agent') agent += profit;
      else store += profit;
    }
    return { storefrontProfit: store, agentProfit: agent };
  }, [rangeOrders, wholesaleCosts]);

  if (!unlocked) {
    return (
      <div className="min-h-svh bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_55%,#F3F6FA_100%)] text-[#071B3A] flex items-center justify-center px-4 py-10">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void loadConsoleData(pin, true);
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
              Administrative Console
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your admin password to manage live orders, stock wallet, and pricing.
            </p>
          </div>

          <div>
            <label htmlFor="adminPin" className="block text-xs font-bold text-slate-600 mb-1.5">
              Admin Password
            </label>
            <div className="relative">
              <input
                id="adminPin"
                type={showLoginPwd ? 'text' : 'password'}
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Enter admin password..."
                className="w-full h-11 pl-4 pr-11 rounded-2xl bg-[#F3F6FA] border border-slate-200 text-sm font-mono slashed-zero focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                required
              />
              <button
                type="button"
                onClick={() => setShowLoginPwd((v) => !v)}
                aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                title={showLoginPwd ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 hover:text-[#071B3A] hover:bg-slate-200/70 transition-colors"
              >
                {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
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

  const persistKillswitches = async (nextKs: typeof killswitches, summary: string) => {
    setKillswitches(nextKs);
    setSavingKillswitch(true);
    const res = await fetch('/api/admin/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-password': pin, 'x-admin-pin': pin },
      body: JSON.stringify({
        key: 'service_killswitches',
        value: nextKs,
      }),
    });
    setSavingKillswitch(false);
    if (res.ok) {
      showToast('ok', summary);
      addAudit('KILLSWITCH_UPDATED', summary);
      void loadConsoleData(pin);
    } else {
      showToast('err', 'Failed to update service killswitch');
    }
  };

  const renderServiceKillswitchesCard = () => {
    const items: Array<{ key: keyof Omit<typeof killswitches, 'restockLabel' | 'all_services'>; label: string; sub: string }> = [
      { key: 'mtn_data', label: 'MTN Data Bundles', sub: 'All MTN 90-Day bundles' },
      { key: 'telecel_data', label: 'Telecel Data Bundles', sub: 'All Telecel bundles' },
      { key: 'at_data', label: 'AirtelTigo Data Bundles', sub: 'All AirtelTigo bundles' },
      { key: 'mashup', label: 'MTN MashUp Packs', sub: 'Data + Voice Mashup' },
      { key: 'airtime', label: 'Instant Airtime Top-Up', sub: 'All-network airtime' },
      { key: 'result_checker', label: 'WAEC / BECE Checkers', sub: 'Exam result PINs' },
      { key: 'tv_subscription', label: 'TV Subscriptions', sub: 'DStv, GOtv & StarTimes' },
    ];

    return (
      <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-[#071B3A]">Master Service Killswitches</h3>
            <p className="text-xs text-slate-500">
              Instantly lock any storefront service with a &ldquo;{killswitches.restockLabel || 'Now Restocking...'}&rdquo; badge.
            </p>
          </div>
          <button
            type="button"
            disabled={savingKillswitch}
            onClick={() => {
              const nextAll = !killswitches.all_services;
              void persistKillswitches(
                { ...killswitches, all_services: nextAll },
                nextAll
                  ? `Entire Storefront LOCKED (${killswitches.restockLabel || 'Now Restocking...'})`
                  : 'Entire Storefront UNLOCKED (Live)'
              );
            }}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-colors ${
              killswitches.all_services
                ? 'bg-rose-600 text-white'
                : 'bg-[#071B3A] hover:bg-[#145DA0] text-white'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            {killswitches.all_services ? 'Master Lock: ACTIVE (Tap to Unlock)' : 'Lock Entire Storefront'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="font-bold text-slate-600">Lock Badge Text:</label>
          <input
            type="text"
            value={killswitches.restockLabel}
            onChange={(e) => setKillswitches((prev) => ({ ...prev, restockLabel: e.target.value }))}
            placeholder="Now Restocking..."
            className="flex-1 min-w-[180px] max-w-xs h-9 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] font-semibold"
          />
          <button
            type="button"
            disabled={savingKillswitch}
            onClick={() =>
              void persistKillswitches(
                killswitches,
                `Updated restock badge to "${killswitches.restockLabel || 'Now Restocking...'}"`
              )
            }
            className="h-9 px-3.5 rounded-xl bg-[#EAF4FF] hover:bg-blue-100 border border-blue-200 text-[#1677FF] font-bold whitespace-nowrap"
          >
            Save Label
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          {items.map((svc) => {
            const isLocked = Boolean(killswitches.all_services || killswitches[svc.key]);
            return (
              <div
                key={svc.key}
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  isLocked
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-[#F3F6FA] border-slate-200/80'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#071B3A] truncate">{svc.label}</p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {isLocked ? (killswitches.restockLabel || 'Now Restocking...') : svc.sub}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={savingKillswitch || killswitches.all_services}
                  onClick={() => {
                    const nextLocked = !killswitches[svc.key];
                    void persistKillswitches(
                      { ...killswitches, [svc.key]: nextLocked },
                      nextLocked
                        ? `${svc.label} locked (${killswitches.restockLabel || 'Now Restocking...'})`
                        : `${svc.label} unlocked (Live)`
                    );
                  }}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
                    isLocked
                      ? 'bg-amber-500 text-white'
                      : 'bg-[#16A34A]/15 text-[#15803D] border border-[#16A34A]/30'
                  }`}
                >
                  {isLocked ? 'Locked (Restocking)' : 'Live'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`min-h-svh overflow-x-hidden transition-colors ${
        darkMode
          ? 'bg-[#071124] text-slate-100'
          : 'bg-[linear-gradient(180deg,#EAF4FF_0%,#F3F6FA_45%,#F3F6FA_100%)] text-[#071B3A]'
      }`}
    >
      {/* Mobile table-to-card layout: no sideways scrolling on phones */}
      <style>{`
        @media (max-width: 639px) {
          .admin-stack, .admin-stack tbody, .admin-stack tr, .admin-stack td { display: block; width: 100%; min-width: 0; }
          .admin-stack thead { display: none; }
          .admin-stack tr { padding: 10px 14px; border-bottom: 1px solid #e2e8f0; }
          .admin-stack tr:last-child { border-bottom: 0; }
          .admin-stack td { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0 !important; border: 0 !important; text-align: right; overflow-wrap: anywhere; }
          .admin-stack td::before { content: attr(data-l); flex-shrink: 0; font-size: 10px; font-weight: 800; letter-spacing: .04em; text-transform: uppercase; color: #94a3b8; text-align: left; }
          .admin-stack td[colspan] { display: block; text-align: center; }
          .admin-stack td[colspan]::before { display: none; }
          .admin-stack-orders td:nth-child(1)::before { content: 'Ref'; }
          .admin-stack-orders td:nth-child(2)::before { content: 'Recipient'; }
          .admin-stack-orders td:nth-child(3)::before { content: 'Bundle'; }
          .admin-stack-orders td:nth-child(4)::before { content: 'Method'; }
          .admin-stack-orders td:nth-child(5)::before { content: 'Paid'; }
          .admin-stack-orders td:nth-child(6)::before { content: 'Status'; }
          .admin-stack-orders td:nth-child(7)::before { content: 'Actions'; }
          .admin-stack-pricing td:nth-child(1)::before { content: 'Network'; }
          .admin-stack-pricing td:nth-child(2)::before { content: 'Bundle'; }
          .admin-stack-pricing td:nth-child(3)::before { content: 'Wholesale'; }
          .admin-stack-pricing td:nth-child(4)::before { content: 'Storefront'; }
          .admin-stack-pricing td:nth-child(5)::before { content: 'Store Profit'; }
          .admin-stack-pricing td:nth-child(6)::before { content: 'Agent Price'; }
          .admin-stack-pricing td:nth-child(7)::before { content: 'Agent Profit'; }
          .admin-stack-agents td:nth-child(1)::before { content: 'User'; }
          .admin-stack-agents td:nth-child(2)::before { content: 'Role'; }
          .admin-stack-agents td:nth-child(3)::before { content: 'Wallet'; }
          .admin-stack-agents td:nth-child(4)::before { content: 'Actions'; }
          .admin-stack-payouts td:nth-child(1)::before { content: 'Agent'; }
          .admin-stack-payouts td:nth-child(2)::before { content: 'MoMo'; }
          .admin-stack-payouts td:nth-child(3)::before { content: 'Amount'; }
          .admin-stack-payouts td:nth-child(4)::before { content: 'Status'; }
          .admin-stack-payouts td:nth-child(5)::before { content: 'Actions'; }
        }
      `}</style>

      {/* Executive Top Bar */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-xl border-b ${
          darkMode ? 'bg-[#0B1730]/90 border-slate-800' : 'bg-white/85 border-slate-200/80'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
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
              className="h-7 sm:h-8 w-auto object-contain shrink-0"
            />
            <div className="hidden sm:block border-l border-slate-200/70 pl-3">
              <p className={`text-xs font-extrabold ${darkMode ? 'text-white' : 'text-[#071B3A]'}`}>Admin Portal</p>
              <p className="text-[11px] text-slate-500">Live Operations</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadConsoleData(pin)}
              disabled={loading}
              aria-label="Refresh admin data"
              className="inline-flex items-center justify-center gap-1.5 w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 border border-slate-200 text-xs font-bold text-[#071B3A] whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#1677FF] ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <Link
              href="/store"
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
            >
              Store
              <ExternalLink className="w-3 h-3" />
            </Link>
            <button
              type="button"
              onClick={() => {
                try {
                  window.sessionStorage.removeItem('xdg_admin_session_pwd');
                } catch {
                  // ignore
                }
                setPin('');
                setUnlocked(false);
              }}
              aria-label="Lock admin session"
              className="inline-flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:h-auto sm:px-3 sm:py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Lock</span>
            </button>
          </div>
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
                    { id: 'communications' as AdminTab, label: 'Announcements', icon: Bell },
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
                    href="/store"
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
                  try {
                    window.sessionStorage.removeItem('xdg_admin_session_pwd');
                  } catch {
                    // ignore
                  }
                  setPin('');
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
      <div className="max-w-7xl mx-auto px-3 sm:px-4 pt-4 pb-24 lg:py-5 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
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
            <div className="space-y-4">
              {/* Operations Command Bar */}
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="grid grid-cols-4 sm:flex items-center gap-1.5 w-full sm:w-auto">
                  {(
                    [
                      { id: 'today', label: 'Today' },
                      { id: '7d', label: '7 Days' },
                      { id: '30d', label: '30 Days' },
                      { id: 'all', label: 'All Time' },
                    ] as const
                  ).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setOverviewRange(r.id)}
                      className={`px-2 sm:px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-bold text-center whitespace-nowrap transition-colors ${
                        overviewRange === r.id
                          ? 'bg-[#071B3A] text-white'
                          : 'bg-[#F3F6FA] hover:bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setDispatchModalOpen(true)}
                    className="flex-1 sm:flex-none px-3.5 py-2 sm:py-1.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap shadow-xs text-center"
                  >
                    + Manual Dispatch
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('communications')}
                    className="px-3.5 py-2 sm:py-1.5 rounded-full bg-[#EAF4FF] hover:bg-blue-100 border border-blue-200 text-[#1677FF] text-xs font-bold whitespace-nowrap"
                  >
                    Announce
                  </button>
                  <button
                    type="button"
                    onClick={() => void syncLiveDelivery()}
                    disabled={syncingDelivery}
                    className="inline-flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 border border-slate-200 text-[#071B3A] text-xs font-bold whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 text-[#1677FF] ${syncingDelivery ? 'animate-spin' : ''}`} />
                    {syncingDelivery ? 'Syncing...' : 'Sync'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
                <div className="col-span-2 sm:col-span-1 rounded-2xl bg-[linear-gradient(135deg,#071B3A_0%,#145DA0_58%,#1677FF_100%)] border border-[#00D9FF]/40 text-white p-4 shadow-md shadow-[#1677FF]/20">
                  <p className="text-[11px] font-bold uppercase text-[#BAE6FD]">Stock API Wallet</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{formatGHS(stockBalance)}</p>
                  <p className="text-[11px] text-[#00D9FF] mt-1 font-semibold">Bundle Server</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#1677FF_0%,#00A6FF_100%)] text-white p-4 shadow-md shadow-[#1677FF]/20">
                  <p className="text-[11px] font-bold uppercase text-white/85">Total Orders</p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{rangeOrders.length}</p>
                  <p className="text-[11px] text-white/85 mt-1 font-semibold">{deliveredCount} delivered</p>
                </div>
                <div className="rounded-2xl bg-[linear-gradient(135deg,#0EA5E9_0%,#06B6D4_100%)] text-white p-4 shadow-md shadow-cyan-500/20">
                  <p className="text-[11px] font-bold uppercase text-white/85">
                    {overviewRange === 'today' ? 'GB Sold Today' : 'GB Sold'}
                  </p>
                  <p className="text-xl sm:text-2xl font-extrabold mt-1 tabular-nums slashed-zero">{gbSoldToday} GB</p>
                  <p className="text-[11px] text-white/85 mt-1 font-semibold">
                    {overviewRange === 'all' ? 'All-time volume' : `Selected range`}
                  </p>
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

              {/* Profit Breakdown (Storefront vs Agents) */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Storefront Profit</p>
                  <p className="text-lg sm:text-xl font-extrabold mt-1 tabular-nums slashed-zero text-[#16A34A]">
                    {formatGHS(storefrontProfit)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Retail minus wholesale</p>
                </div>
                <div className="rounded-2xl bg-white border border-slate-200/80 p-3.5 sm:p-4 shadow-xs">
                  <p className="text-[11px] font-bold uppercase text-slate-500">Agent Profit</p>
                  <p className="text-lg sm:text-xl font-extrabold mt-1 tabular-nums slashed-zero text-[#1677FF]">
                    {formatGHS(agentProfit)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Agent price minus wholesale</p>
                </div>
              </div>

              {/* Live Delivery Tracker (Bundle Server Realtime Sync) */}
              <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs px-3.5 sm:px-4 py-2.5 sm:py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                  <span className="text-xs font-extrabold text-[#071B3A]">Live Delivery</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
                  {deliveryFeeds.map((feed) => (
                    <div
                      key={feed.network}
                      className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 py-1 rounded-full bg-[#F3F6FA] border border-slate-200/80 text-[11px] whitespace-nowrap shrink-0"
                    >
                      <span className="font-extrabold text-[#071B3A]">{feed.label}</span>
                      <span className="font-bold text-[#15803D]">{feed.status}</span>
                      <span className="text-slate-400">&bull;</span>
                      <span className="font-semibold text-[#1677FF]">{feed.eta}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-[#071B3A]">Recent Live Orders</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#1677FF] hover:underline whitespace-nowrap"
                  >
                    View All
                  </button>
                </div>

                {/* Mobile Order Cards */}
                <div className="sm:hidden divide-y divide-slate-100">
                  {rangeOrders.length === 0 ? (
                    <p className="px-4 py-8 text-center text-xs text-slate-400">No orders recorded in this range.</p>
                  ) : (
                    rangeOrders.slice(0, 10).map((o) => (
                      <div key={o.reference} className="p-3.5 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#071B3A] truncate">{o.bundleTitle}</span>
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${STATUS_STYLE[o.status] || ''}`}>
                            {o.status}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="font-mono slashed-zero">{o.phone} &bull; {o.reference}</span>
                          <span className="font-extrabold text-[#071B3A] slashed-zero">{formatGHS(o.totalPaid)}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Desktop Table */}
                <div className="hidden sm:block overflow-x-auto">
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
                      {rangeOrders.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                            No orders recorded in this range.
                          </td>
                        </tr>
                      ) : (
                        rangeOrders.slice(0, 10).map((o) => (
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
            <div className="space-y-3.5 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2">
                <div className="flex items-center gap-2 w-full sm:w-auto sm:flex-1 sm:max-w-xs">
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search phone or reference..."
                      className="w-full h-9 pl-8 pr-3 rounded-full bg-white border border-slate-200 text-xs"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 max-w-full">
                  {(['all', 'DELIVERED', 'PROCESSING', 'ON HOLD', 'REFUNDED'] as OrderFilter[]).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setOrderFilter(f)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border shrink-0 ${
                        orderFilter === f
                          ? 'bg-[#071B3A] text-white border-[#071B3A]'
                          : 'bg-white border-slate-200 text-slate-600'
                      }`}
                    >
                      {f === 'all' ? 'All' : f}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const rows = [
                        ['Reference', 'Recipient', 'Bundle', 'Tier', 'Method', 'Paid', 'Status', 'CreatedAt'],
                        ...filteredOrders.map((o) => [
                          o.reference,
                          o.phone,
                          o.bundleTitle,
                          o.tier,
                          o.method,
                          String(o.totalPaid),
                          o.status,
                          o.createdAt,
                        ]),
                      ];
                      const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
                      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `xpressdatagh-orders-${new Date().toISOString().slice(0, 10)}.csv`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="sm:ml-auto px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-[#071B3A] whitespace-nowrap shrink-0"
                  >
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="admin-stack admin-stack-orders w-full sm:min-w-[740px] text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-4 py-2.5">Ref</th>
                        <th className="px-4 py-2.5">Recipient</th>
                        <th className="px-4 py-2.5">Bundle</th>
                        <th className="px-4 py-2.5">Method</th>
                        <th className="px-4 py-2.5">Paid</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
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
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-1.5">
                                {o.status !== 'DELIVERED' && o.status !== 'REFUNDED' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await fetch('/api/admin/orders/action', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                        body: JSON.stringify({ orderId: o.id, action: 'mark_delivered' }),
                                      });
                                      if (res.ok) {
                                        showToast('ok', `Order ${o.reference} marked Delivered`);
                                        void loadConsoleData(pin);
                                      } else {
                                        showToast('err', 'Failed to update order');
                                      }
                                    }}
                                    className="px-2 py-1 rounded-lg bg-[#16A34A]/10 text-[#15803D] font-bold text-[10px] whitespace-nowrap"
                                  >
                                    Delivered
                                  </button>
                                )}
                                {o.status === 'ON HOLD' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await fetch('/api/admin/orders/action', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                        body: JSON.stringify({ orderId: o.id, action: 'retry' }),
                                      });
                                      if (res.ok) {
                                        showToast('ok', `Retrying ${o.reference}`);
                                        void loadConsoleData(pin);
                                      } else {
                                        showToast('err', 'Retry failed');
                                      }
                                    }}
                                    className="px-2 py-1 rounded-lg bg-[#1677FF]/10 text-[#1677FF] font-bold text-[10px] whitespace-nowrap"
                                  >
                                    Retry
                                  </button>
                                )}
                                {o.status !== 'REFUNDED' && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await fetch('/api/admin/orders/action', {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                        body: JSON.stringify({ orderId: o.id, action: 'refund_wallet', reason: 'Admin refund' }),
                                      });
                                      if (res.ok) {
                                        showToast('ok', `Refunded ${o.reference} to wallet`);
                                        void loadConsoleData(pin);
                                      } else {
                                        showToast('err', 'Refund failed');
                                      }
                                    }}
                                    className="px-2 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold text-[10px] whitespace-nowrap"
                                  >
                                    Refund
                                  </button>
                                )}
                              </div>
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
                  <p className="text-xs text-slate-500">
                    {pricingUnlocked
                      ? 'Pricing unlocked â€” edit storefront or agent prices below.'
                      : 'Prices are locked. Enter admin password to unlock editing.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#071B3A] text-[#00D9FF] text-xs font-bold slashed-zero">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Stock Balance: {formatGHS(stockBalance)}
                  </span>
                  {pricingUnlocked ? (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          const items = Object.entries(customPrices).map(([productId, val]) => {
                            const draft = priceDrafts[productId];
                            const parsedRetail = draft ? parseFloat(draft.retailPrice) : NaN;
                            const parsedAgent = draft ? parseFloat(draft.agentPrice) : NaN;
                            return {
                              productId,
                              retailPrice: Number.isFinite(parsedRetail) && parsedRetail > 0 ? parsedRetail : val.retailPrice,
                              agentPrice: Number.isFinite(parsedAgent) && parsedAgent > 0 ? parsedAgent : val.agentPrice,
                              promoPrice: null,
                              isActive: val.isActive !== false,
                            };
                          });
                          const res = await fetch('/api/admin/products/update', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-password': pin, 'x-admin-pin': pin },
                            body: JSON.stringify({ items }),
                          });
                          if (res.ok) {
                            showToast('ok', 'Prices saved & synced to Storefront');
                            addAudit('Pricing Saved', 'Persisted & synced storefront/agent prices');
                            void loadConsoleData(pin);
                          } else {
                            const err = await res.json().catch(() => ({}));
                            showToast('err', err.error || 'Failed to save prices');
                          }
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap"
                      >
                        Save Prices
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPricingUnlocked(false);
                          setShowPricingPinPrompt(false);
                          addAudit('Pricing Locked', 'Locked storefront pricing');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold whitespace-nowrap"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Lock Pricing
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setShowPricingPinPrompt((v) => !v);
                        setPricingPinError(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      Unlock Pricing
                    </button>
                  )}
                </div>
              </div>

              {showPricingPinPrompt && !pricingUnlocked && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (pricingPinInput.trim() === pin) {
                      setPricingUnlocked(true);
                      setShowPricingPinPrompt(false);
                      setPricingPinInput('');
                      setPricingPinError(null);
                      addAudit('Pricing Unlocked', 'Verified admin password to edit storefront prices');
                    } else {
                      setPricingPinError('Incorrect admin password.');
                    }
                  }}
                  className="p-3.5 rounded-2xl bg-[#F3F6FA] border border-slate-200/80 flex flex-wrap items-center gap-2.5"
                >
                  <div className="relative">
                    <input
                      type={showPricingPwd ? 'text' : 'password'}
                      value={pricingPinInput}
                      onChange={(e) => setPricingPinInput(e.target.value)}
                      placeholder="Enter admin password..."
                      className="h-9 pl-3 pr-9 rounded-xl bg-white border border-slate-200 text-xs font-mono text-[#071B3A] focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPricingPwd((v) => !v)}
                      aria-label={showPricingPwd ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#071B3A]"
                    >
                      {showPricingPwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="h-9 px-4 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    Verify &amp; Unlock
                  </button>
                  {pricingPinError && <span className="text-xs font-semibold text-rose-600">{pricingPinError}</span>}
                </form>
              )}

              <div className="overflow-x-auto">
                <table className="admin-stack admin-stack-pricing w-full sm:min-w-[680px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2">Network</th>
                      <th className="px-3 py-2">Bundle</th>
                      <th className="px-3 py-2">Wholesale</th>
                      <th className="px-3 py-2">Storefront</th>
                      <th className="px-3 py-2">Store Profit</th>
                      <th className="px-3 py-2">Agent Price</th>
                      <th className="px-3 py-2">Agent Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {BUNDLES.filter((b) => b.category === 'non_expiry_data').map((b) => {
                      const entry = customPrices[b.id] ?? { retailPrice: b.retailPrice, agentPrice: b.agentPrice };
                      const draft = priceDrafts[b.id] ?? {
                        retailPrice: String(entry.retailPrice),
                        agentPrice: String(entry.agentPrice),
                      };
                      const wholesale = wholesaleCosts[b.id] ?? 0;
                      const retailNum = parseFloat(draft.retailPrice);
                      const agentNum = parseFloat(draft.agentPrice);
                      const effRetail = Number.isFinite(retailNum) ? retailNum : entry.retailPrice;
                      const effAgent = Number.isFinite(agentNum) ? agentNum : entry.agentPrice;
                      const storeProfit = wholesale > 0 ? effRetail - wholesale : null;
                      const agentProfitRow = wholesale > 0 ? effAgent - wholesale : null;
                      return (
                        <tr key={b.id}>
                          <td className="px-3 py-2.5 font-bold">{b.networkLabel}</td>
                          <td className="px-3 py-2.5">{b.volumeLabel}</td>
                          <td className="px-3 py-2.5 font-semibold text-slate-500 slashed-zero">
                            {wholesale > 0 ? formatGHS(wholesale) : '—'}
                          </td>
                          <td className="px-3 py-2.5 font-bold slashed-zero">
                            {pricingUnlocked ? (
                              <input
                                type="text"
                                inputMode="decimal"
                                value={draft.retailPrice}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw !== '' && !/^\d*\.?\d{0,2}$/.test(raw)) return;
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [b.id]: { ...draft, retailPrice: raw },
                                  }));
                                }}
                                placeholder="0.00"
                                className="w-24 h-8 px-2 rounded-lg bg-[#F3F6FA] border border-slate-200 text-xs font-bold text-[#071B3A] slashed-zero focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                              />
                            ) : (
                              formatGHS(entry.retailPrice)
                            )}
                          </td>
                          <td className={`px-3 py-2.5 font-bold slashed-zero ${storeProfit !== null && storeProfit < 0 ? 'text-rose-600' : 'text-[#16A34A]'}`}>
                            {storeProfit !== null ? `${storeProfit >= 0 ? '+' : ''}${formatGHS(storeProfit)}` : '—'}
                          </td>
                          <td className="px-3 py-2.5 text-[#1677FF] font-bold slashed-zero">
                            {pricingUnlocked ? (
                              <input
                                type="text"
                                inputMode="decimal"
                                value={draft.agentPrice}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  if (raw !== '' && !/^\d*\.?\d{0,2}$/.test(raw)) return;
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [b.id]: { ...draft, agentPrice: raw },
                                  }));
                                }}
                                placeholder="0.00"
                                className="w-24 h-8 px-2 rounded-lg bg-[#F3F6FA] border border-slate-200 text-xs font-bold text-[#1677FF] slashed-zero focus:outline-none focus:ring-2 focus:ring-[#1677FF]"
                              />
                            ) : (
                              formatGHS(entry.agentPrice)
                            )}
                          </td>
                          <td className={`px-3 py-2.5 font-bold slashed-zero ${agentProfitRow !== null && agentProfitRow < 0 ? 'text-rose-600' : 'text-[#1677FF]'}`}>
                            {agentProfitRow !== null ? `${agentProfitRow >= 0 ? '+' : ''}${formatGHS(agentProfitRow)}` : '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'agents' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#071B3A]">Users &amp; Agents Directory</h2>
                  <p className="text-xs text-slate-500">
                    {profiles.length} registered user(s) &bull; {agentOrders.length} agent order(s)
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, email, phone..."
                    className="w-full h-9 pl-9 pr-3 rounded-full bg-[#F3F6FA] border border-slate-200 text-xs text-[#071B3A]"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="admin-stack admin-stack-agents w-full sm:min-w-[640px] text-left text-xs">
                  <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                    <tr>
                      <th className="px-3 py-2">User</th>
                      <th className="px-3 py-2">Role</th>
                      <th className="px-3 py-2">Wallet</th>
                      <th className="px-3 py-2">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {profiles
                      .filter((p) => {
                        const q = userSearch.trim().toLowerCase();
                        return !q || `${p.full_name || ''} ${p.email || ''} ${p.phone || ''}`.toLowerCase().includes(q);
                      })
                      .map((p) => (
                        <tr key={p.id}>
                          <td className="px-3 py-2.5">
                            <p className="font-bold text-[#071B3A]">{p.full_name || 'User'}</p>
                            <p className="text-[11px] text-slate-500">{p.email || p.phone || p.id.slice(0, 8)}</p>
                          </td>
                          <td className="px-3 py-2.5 uppercase font-bold text-[11px] text-[#1677FF]">{p.role}</td>
                          <td className="px-3 py-2.5 font-bold slashed-zero">{formatGHS(Number(p.wallet_balance || 0))}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-1.5">
                              {p.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const nextRole = p.role === 'agent' ? 'customer' : 'agent';
                                    const res = await fetch('/api/admin/users/action', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                      body: JSON.stringify({ userId: p.id, action: 'set_role', role: nextRole }),
                                    });
                                    if (res.ok) {
                                      showToast('ok', `Updated role to ${nextRole}`);
                                      void loadConsoleData(pin);
                                    } else {
                                      showToast('err', 'Failed to update role');
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#1677FF]/10 text-[#1677FF] font-bold text-[10px] whitespace-nowrap"
                                >
                                  {p.role === 'agent' ? 'Demote' : 'Make Agent'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setWalletModalUser(p);
                                  setWalletDelta('');
                                  setWalletReason('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#16A34A]/10 text-[#15803D] font-bold text-[10px] whitespace-nowrap"
                              >
                                Adjust Wallet
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    {profiles.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-slate-400">
                          No user profiles found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {walletModalUser && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!confirmHighRiskAction()) return;
                    const res = await fetch('/api/admin/users/action', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      body: JSON.stringify({
                        userId: walletModalUser.id,
                        action: 'wallet_adjust',
                        amount: Number(walletDelta),
                        reason: walletReason,
                      }),
                    });
                    if (res.ok) {
                      showToast('ok', 'Wallet adjusted');
                      setWalletModalUser(null);
                      void loadConsoleData(pin);
                    } else {
                      showToast('err', 'Wallet adjustment failed');
                    }
                  }}
                  className="p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80 space-y-3"
                >
                  <p className="text-xs font-extrabold text-[#071B3A]">
                    Adjust Wallet: {walletModalUser.email || walletModalUser.id.slice(0, 8)}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="number"
                      step="0.01"
                      value={walletDelta}
                      onChange={(e) => setWalletDelta(e.target.value)}
                      placeholder="Amount (+credit / -debit)"
                      className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs"
                      required
                    />
                    <input
                      type="text"
                      value={walletReason}
                      onChange={(e) => setWalletReason(e.target.value)}
                      placeholder="Required reason note..."
                      className="flex-1 min-w-[180px] h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs"
                      required
                    />
                    <button
                      type="submit"
                      className="h-9 px-4 rounded-xl bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap"
                    >
                      Apply
                    </button>
                    <button
                      type="button"
                      onClick={() => setWalletModalUser(null)}
                      className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-bold whitespace-nowrap"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'payouts' && (
            <div className="space-y-4">
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
                <h2 className="text-base font-extrabold text-[#071B3A]">Withdrawals Queue</h2>
                <div className="overflow-x-auto">
                  <table className="admin-stack admin-stack-payouts w-full sm:min-w-[580px] text-left text-xs">
                    <thead className="bg-[#F8FAFC] text-slate-400 uppercase text-[10px]">
                      <tr>
                        <th className="px-3 py-2">Agent</th>
                        <th className="px-3 py-2">MoMo</th>
                        <th className="px-3 py-2">Amount</th>
                        <th className="px-3 py-2">Status</th>
                        <th className="px-3 py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {withdrawals.map((w) => (
                        <tr key={w.id}>
                          <td className="px-3 py-2.5 font-semibold">{w.agent_email || 'Agent'}</td>
                          <td className="px-3 py-2.5 font-mono slashed-zero">{w.momo_number}</td>
                          <td className="px-3 py-2.5 font-bold slashed-zero">{formatGHS(Number(w.amount || 0))}</td>
                          <td className="px-3 py-2.5 font-bold">{w.status}</td>
                          <td className="px-3 py-2.5">
                            {w.status === 'PENDING' && (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirmHighRiskAction()) return;
                                    const res = await fetch('/api/admin/finance/action', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                      body: JSON.stringify({ action: 'pay_withdrawal', withdrawalId: w.id }),
                                    });
                                    if (res.ok) {
                                      showToast('ok', 'Withdrawal marked Paid');
                                      void loadConsoleData(pin);
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#16A34A]/10 text-[#15803D] font-bold text-[10px] whitespace-nowrap"
                                >
                                  Mark Paid
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (!confirmHighRiskAction()) return;
                                    const res = await fetch('/api/admin/finance/action', {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                                      body: JSON.stringify({ action: 'reject_withdrawal', withdrawalId: w.id, reason: 'Rejected by admin' }),
                                    });
                                    if (res.ok) {
                                      showToast('ok', 'Withdrawal rejected & refunded');
                                      void loadConsoleData(pin);
                                    }
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-bold text-[10px] whitespace-nowrap"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                      {withdrawals.length === 0 && (
                        <tr>
                          <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                            No pending agent payout requests.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
                <h2 className="text-base font-extrabold text-[#071B3A]">Promo Codes</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const res = await fetch('/api/admin/finance/action', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      body: JSON.stringify({
                        action: 'create_promo',
                        code: newPromoCode,
                        discountPercent: Number(newPromoDiscount),
                        maxUses: Number(newPromoMaxUses),
                      }),
                    });
                    if (res.ok) {
                      showToast('ok', 'Promo code created');
                      setNewPromoCode('');
                      void loadConsoleData(pin);
                    } else {
                      showToast('err', 'Failed to create promo');
                    }
                  }}
                  className="flex flex-wrap gap-2"
                >
                  <input
                    type="text"
                    value={newPromoCode}
                    onChange={(e) => setNewPromoCode(e.target.value)}
                    placeholder="CODE (e.g. XPRESS10)"
                    className="h-9 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs uppercase"
                    required
                  />
                  <input
                    type="number"
                    value={newPromoDiscount}
                    onChange={(e) => setNewPromoDiscount(e.target.value)}
                    placeholder="% off"
                    className="w-20 h-9 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs"
                    required
                  />
                  <input
                    type="number"
                    value={newPromoMaxUses}
                    onChange={(e) => setNewPromoMaxUses(e.target.value)}
                    placeholder="Max uses"
                    className="w-24 h-9 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs"
                    required
                  />
                  <button type="submit" className="h-9 px-4 rounded-xl bg-[#1677FF] text-white text-xs font-bold whitespace-nowrap">
                    Create Promo
                  </button>
                </form>
                <div className="divide-y divide-slate-100 text-xs">
                  {promoCodes.map((pc) => (
                    <div key={pc.id} className="py-2 flex items-center justify-between gap-2">
                      <span className="font-mono font-bold slashed-zero">
                        {pc.code} ({pc.discount_percent}% &bull; {pc.uses_count}/{pc.max_uses})
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await fetch('/api/admin/finance/action', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                            body: JSON.stringify({ action: 'toggle_promo', promoId: pc.id, isActive: !pc.is_active }),
                          });
                          if (res.ok) void loadConsoleData(pin);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          pc.is_active ? 'bg-[#16A34A]/10 text-[#15803D]' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {pc.is_active ? 'Active' : 'Disabled'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'communications' && (
            <div className="space-y-4">
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-extrabold text-[#071B3A]">Storefront Banner &amp; Support Links</h2>
                    <p className="text-xs text-slate-500">Show or hide live announcements across xpressdatagh.com.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBannerEnabled((v) => !v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                      bannerEnabled ? 'bg-[#16A34A] text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {bannerEnabled ? 'Banner: Visible' : 'Banner: Hidden'}
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-600 mb-1">Banner Message</label>
                    <input
                      type="text"
                      value={bannerMessage}
                      onChange={(e) => setBannerMessage(e.target.value)}
                      placeholder="e.g. MTN orders are delivering within 5 minutes..."
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Banner Type</label>
                    <select
                      value={bannerType}
                      onChange={(e) => setBannerType(e.target.value === 'warning' ? 'warning' : 'info')}
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    >
                      <option value="info">Info (Blue)</option>
                      <option value="warning">Warning (Amber)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Optional Link Label</label>
                    <input
                      type="text"
                      value={bannerLinkLabel}
                      onChange={(e) => setBannerLinkLabel(e.target.value)}
                      placeholder="e.g. Learn more"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">WhatsApp Channel URL</label>
                    <input
                      type="url"
                      value={whatsappChannelUrl}
                      onChange={(e) => setWhatsappChannelUrl(e.target.value)}
                      placeholder="https://whatsapp.com/channel/..."
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">24/7 Support Link</label>
                    <input
                      type="url"
                      value={supportLinkUrl}
                      onChange={(e) => setSupportLinkUrl(e.target.value)}
                      placeholder="https://wa.me/233..."
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  disabled={savingBanner}
                  onClick={async () => {
                    setSavingBanner(true);
                    const res = await fetch('/api/admin/settings', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      body: JSON.stringify({
                        key: 'storefront_banner',
                        value: {
                          enabled: bannerEnabled,
                          message: bannerMessage,
                          type: bannerType,
                          linkLabel: bannerLinkLabel,
                          linkUrl: bannerLinkUrl,
                          whatsappChannelUrl,
                          supportLinkUrl,
                        },
                      }),
                    });
                    setSavingBanner(false);
                    if (res.ok) {
                      showToast('ok', 'Storefront banner saved');
                      void loadConsoleData(pin);
                    } else {
                      showToast('err', 'Failed to save banner');
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                >
                  {savingBanner ? 'Saving...' : 'Save Banner & Links'}
                </button>
              </div>

              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
                <h2 className="text-base font-extrabold text-[#071B3A]">Broadcast Email (Resend)</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBroadcastSending(true);
                    const res = await fetch('/api/admin/communications/broadcast', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      body: JSON.stringify({
                        audience: broadcastAudience,
                        subject: broadcastSubject,
                        message: broadcastMessage,
                      }),
                    });
                    setBroadcastSending(false);
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      showToast('ok', `Broadcast sent to ${data.recipientCount || 0} recipient(s)`);
                      setBroadcastSubject('');
                      setBroadcastMessage('');
                      void loadConsoleData(pin);
                    } else {
                      showToast('err', data.error || 'Broadcast failed');
                    }
                  }}
                  className="space-y-3 text-xs"
                >
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Audience</label>
                    <select
                      value={broadcastAudience}
                      onChange={(e) => setBroadcastAudience(e.target.value === 'agents' ? 'agents' : 'all')}
                      className="w-full sm:w-64 h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    >
                      <option value="all">All Users</option>
                      <option value="agents">Agents Only</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Subject</label>
                    <input
                      type="text"
                      value={broadcastSubject}
                      onChange={(e) => setBroadcastSubject(e.target.value)}
                      placeholder="Important update from XpressDataGH"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Message</label>
                    <textarea
                      rows={4}
                      value={broadcastMessage}
                      onChange={(e) => setBroadcastMessage(e.target.value)}
                      placeholder="Write your announcement..."
                      className="w-full p-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={broadcastSending}
                    className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    {broadcastSending ? 'Sending...' : 'Send Broadcast'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-4">
              {renderServiceKillswitchesCard()}
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#071B3A]">Business Controls &amp; Settings</h2>
                  <p className="text-xs text-slate-500">Persistent platform limits, maintenance mode, and fee controls.</p>
                </div>
                <button
                  type="button"
                  onClick={() => void checkSystemHealth()}
                  disabled={healthStatus === 'checking'}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 border border-slate-200 text-[#071B3A] text-xs font-bold whitespace-nowrap"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-[#1677FF] ${healthStatus === 'checking' ? 'animate-spin' : ''}`} />
                  {healthStatus === 'checking' ? 'Checking...' : 'Run Health Check'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#071B3A]">Maintenance Mode</p>
                    <p className="text-slate-500 mt-0.5">Pause storefront checkout</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMaintenanceMode((v) => !v)}
                    className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap ${
                      maintenanceMode ? 'bg-rose-600 text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {maintenanceMode ? 'ON' : 'OFF'}
                  </button>
                </div>
                <div className="p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#071B3A]">Pass Paystack Fee to Customer</p>
                    <p className="text-slate-500 mt-0.5">Otherwise absorbed by store</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPassFeeToCustomer((v) => !v)}
                    className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap ${
                      passFeeToCustomer ? 'bg-[#16A34A] text-white' : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    {passFeeToCustomer ? 'Customer Pays' : 'Absorbed'}
                  </button>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Min Deposit (GHS)</label>
                  <input
                    type="number"
                    value={minDeposit}
                    onChange={(e) => setMinDeposit(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Max Deposit (GHS)</label>
                  <input
                    type="number"
                    value={maxDeposit}
                    onChange={(e) => setMaxDeposit(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Min Agent Withdrawal (GHS)</label>
                  <input
                    type="number"
                    value={minWithdrawal}
                    onChange={(e) => setMinWithdrawal(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Maintenance Message</label>
                  <input
                    type="text"
                    value={maintenanceMessage}
                    onChange={(e) => setMaintenanceMessage(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                  />
                </div>
              </div>

              <button
                type="button"
                disabled={savingSettings}
                onClick={async () => {
                  setSavingSettings(true);
                  const res = await fetch('/api/admin/settings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                    body: JSON.stringify({
                      key: 'maintenance',
                      value: {
                        enabled: maintenanceMode,
                        message: maintenanceMessage,
                        minDeposit: Number(minDeposit),
                        maxDeposit: Number(maxDeposit),
                        minWithdrawal: Number(minWithdrawal),
                        passFeeToCustomer,
                      },
                    }),
                  });
                  setSavingSettings(false);
                  if (res.ok) {
                    showToast('ok', 'Settings saved to Supabase');
                    void loadConsoleData(pin);
                  } else {
                    showToast('err', 'Failed to save settings');
                  }
                }}
                className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
              >
                {savingSettings ? 'Saving...' : 'Save Settings'}
              </button>

              {/* Notification Thresholds, Deposit Alert & Sent Logs */}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#071B3A]">Resend Email Alerts &amp; Low-Balance Cooldown</h3>
                    <p className="text-xs text-slate-500">
                      Anti-spam state machine only fires once per threshold crossing (resets to OK above warning threshold).
                    </p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold uppercase whitespace-nowrap ${
                      notifLowBalState === 'critical'
                        ? 'bg-rose-50 text-rose-600 border border-rose-200'
                        : notifLowBalState === 'warning'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-[#16A34A]/10 text-[#15803D] border border-[#16A34A]/25'
                    }`}
                  >
                    Alert State: {notifLowBalState}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Admin Alert Email</label>
                    <input
                      type="email"
                      value={notifAlertEmail}
                      onChange={(e) => setNotifAlertEmail(e.target.value)}
                      placeholder="support@xpressdatagh.com"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Warning Threshold (GHS)</label>
                    <input
                      type="number"
                      value={notifWarningThreshold}
                      onChange={(e) => setNotifWarningThreshold(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] slashed-zero"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Critical Threshold (GHS)</label>
                    <input
                      type="number"
                      value={notifCriticalThreshold}
                      onChange={(e) => setNotifCriticalThreshold(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A] slashed-zero"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingNotif}
                    onClick={async () => {
                      setSavingNotif(true);
                      const res = await fetch('/api/admin/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                        body: JSON.stringify({
                          action: 'update_config',
                          adminAlertEmail: notifAlertEmail,
                          warningThreshold: Number(notifWarningThreshold),
                          criticalThreshold: Number(notifCriticalThreshold),
                        }),
                      });
                      setSavingNotif(false);
                      if (res.ok) {
                        showToast('ok', 'Alert thresholds saved');
                        void loadConsoleData(pin);
                      } else {
                        showToast('err', 'Failed to save alert settings');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    {savingNotif ? 'Saving...' : 'Save Alert Thresholds'}
                  </button>
                  <button
                    type="button"
                    disabled={testingNotif}
                    onClick={async () => {
                      setTestingNotif(true);
                      const res = await fetch('/api/admin/notifications', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                        body: JSON.stringify({ action: 'test_alert', adminAlertEmail: notifAlertEmail }),
                      });
                      setTestingNotif(false);
                      const d = await res.json().catch(() => ({}));
                      if (res.ok) {
                        showToast('ok', 'Test alert email sent');
                        void loadConsoleData(pin);
                      } else {
                        showToast('err', d.error || 'Test alert failed');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#EAF4FF] hover:bg-blue-100 border border-blue-200 text-[#1677FF] text-xs font-bold whitespace-nowrap"
                  >
                    {testingNotif ? 'Sending...' : 'Send Test Email'}
                  </button>
                  <button
                    type="button"
                    disabled={togglingTelegram}
                    onClick={async () => {
                      const next = !telegramAlertsEnabled;
                      setTogglingTelegram(true);
                      const res = await fetch('/api/admin/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                        body: JSON.stringify({
                          key: 'telegram_alerts',
                          value: { enabled: next },
                        }),
                      });
                      setTogglingTelegram(false);
                      if (res.ok) {
                        setTelegramAlertsEnabled(next);
                        showToast('ok', `Telegram alerts ${next ? 'enabled' : 'disabled'}`);
                        void loadConsoleData(pin);
                      } else {
                        showToast('err', 'Failed to update Telegram setting');
                      }
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap border ${
                      telegramAlertsEnabled
                        ? 'bg-[#16A34A]/12 border-[#16A34A]/30 text-[#15803D]'
                        : 'bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    Telegram Alerts: {telegramAlertsEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    disabled={testingTelegram}
                    onClick={async () => {
                      setTestingTelegram(true);
                      const res = await fetch('/api/admin/notifications/test-telegram', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      });
                      setTestingTelegram(false);
                      const d = await res.json().catch(() => ({}));
                      if (res.ok && d.ok) {
                        showToast('ok', 'Test Telegram alert sent');
                        void loadConsoleData(pin);
                      } else {
                        showToast('err', d.error || 'Telegram test alert failed');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    {testingTelegram ? 'Sending...' : 'Send Test Telegram Alert'}
                  </button>
                  <div className="flex items-center gap-1.5 w-full sm:w-auto sm:ml-auto">
                    <input
                      type="number"
                      value={depositLogAmount}
                      onChange={(e) => setDepositLogAmount(e.target.value)}
                      placeholder="Deposit GHS..."
                      className="h-9 w-32 px-3 rounded-full bg-[#F3F6FA] border border-slate-200 text-xs slashed-zero"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const amt = Number(depositLogAmount);
                        if (!amt || amt <= 0) return;
                        const res = await fetch('/api/admin/notifications', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                          body: JSON.stringify({
                            action: 'record_deposit',
                            amount: amt,
                            newBalance: Number((stockBalance + amt).toFixed(2)),
                          }),
                        });
                        if (res.ok) {
                          setDepositLogAmount('');
                          showToast('ok', 'Stock deposit alert sent & cooldown updated');
                          void loadConsoleData(pin);
                        } else {
                          showToast('err', 'Failed to send deposit alert');
                        }
                      }}
                      className="h-9 px-3.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold whitespace-nowrap"
                    >
                      Log Stock Deposit
                    </button>
                  </div>
                </div>

              {/* Recent Notification Delivery Logs */}
                <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-3.5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#071B3A]">Recent Notification Logs</span>
                    <span className="text-[11px] font-bold text-slate-500">{notifLogs.length} logged</span>
                  </div>
                  <div className="divide-y divide-slate-200/70 max-h-56 overflow-y-auto">
                    {notifLogs.slice(0, 12).map((nl) => (
                      <div key={nl.id} className="py-2 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-[#071B3A] truncate">{nl.subject}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {nl.event_type} &bull; {nl.recipient}
                            {nl.error_message ? ` (${nl.error_message})` : ''}
                          </p>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                            nl.status === 'sent'
                              ? 'bg-[#16A34A]/15 text-[#15803D]'
                              : nl.status === 'failed'
                              ? 'bg-rose-100 text-rose-600'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {nl.status}
                        </span>
                      </div>
                    ))}
                    {notifLogs.length === 0 && (
                      <p className="py-3 text-slate-400">No notification alerts recorded yet.</p>
                    )}
                  </div>
                </div>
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
              <div className="divide-y divide-slate-100 text-xs">
                {dbWebhookLogs.map((w) => (
                  <div key={w.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#071B3A]">{w.provider} &bull; {w.event_type}</p>
                      <p className="text-slate-500 font-mono slashed-zero">{w.reference || w.status}</p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0 slashed-zero">
                      {new Date(w.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
                {dbWebhookLogs.length === 0 && (
                  <p className="py-4 text-slate-400">No webhook deliveries recorded in Supabase yet.</p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'audit' && (
            <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-extrabold text-[#071B3A]">Audit Logs</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold">
                  {dbAuditLogs.length > 0 ? dbAuditLogs.length : auditLogs.length}
                </span>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {(dbAuditLogs.length > 0 ? dbAuditLogs : auditLogs).map((entry) => (
                  <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#071B3A]">{entry.action}</p>
                      <p className="text-slate-500">
                        {'detail' in entry ? entry.detail : `${entry.actor_email || 'admin'} • ${entry.reason || entry.target_id || ''}`}
                      </p>
                    </div>
                    <span className="font-mono text-slate-400 shrink-0 slashed-zero">
                      {'time' in entry ? entry.time : new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="space-y-4">
              {renderServiceKillswitchesCard()}
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-[#071B3A]">Security Center</h2>
                    <p className="text-xs text-slate-500">Session controls, auto-lock, high-risk verification, and security alerts.</p>
                  </div>
                  <button
                    type="button"
                    disabled={savingSecurity}
                    onClick={async () => {
                      setSavingSecurity(true);
                      const res = await fetch('/api/admin/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                        body: JSON.stringify({
                          key: 'security_policy',
                          value: {
                            twoFactorEnabled,
                            idleTimeoutMins,
                            highRiskPinRequired,
                            securityEmailAlerts,
                          },
                        }),
                      });
                      setSavingSecurity(false);
                      if (res.ok) {
                        showToast('ok', 'Security policy saved to Supabase');
                        void loadConsoleData(pin);
                      } else {
                        showToast('err', 'Failed to save security policy');
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                  >
                    {savingSecurity ? 'Saving...' : 'Save Security Policy'}
                  </button>
                </div>

                {/* 1. Active Sessions & Force Sign-Out */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">Active Session &amp; Device Control</p>
                    <p className="text-xs text-slate-500">
                      Signed in as <span className="font-mono font-semibold text-[#071B3A]">{sessionEmail}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={signingOutOthers}
                    onClick={async () => {
                      setSigningOutOthers(true);
                      try {
                        const sb = createBrowserSupabase();
                        await sb.auth.signOut({ scope: 'others' });
                        showToast('ok', 'Signed out all other devices');
                        addAudit('SESSION_SIGN_OUT_OTHERS', 'Revoked other active Supabase sessions');
                      } catch {
                        showToast('err', 'Could not revoke other sessions');
                      } finally {
                        setSigningOutOthers(false);
                      }
                    }}
                    className="px-4 py-2 rounded-full bg-white hover:bg-slate-100 border border-slate-200 text-[#071B3A] text-xs font-bold whitespace-nowrap"
                  >
                    {signingOutOthers ? 'Revoking...' : 'Sign Out Other Devices'}
                  </button>
                </div>

                {/* Existing 2FA Control */}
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

                {/* 2. Idle Auto-Lock Timeout */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">Idle Auto-Lock Timeout</p>
                    <p className="text-xs text-slate-500">Automatically lock admin session after inactivity.</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(
                      [
                        { v: 15, label: '15m' },
                        { v: 30, label: '30m' },
                        { v: 60, label: '60m' },
                        { v: 0, label: 'Off' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setIdleTimeoutMins(opt.v)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                          idleTimeoutMins === opt.v
                            ? 'bg-[#071B3A] text-white'
                            : 'bg-white border border-slate-200 text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 3. High-Risk Action Verification */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">High-Risk Action Verification (PIN / 2FA)</p>
                    <p className="text-xs text-slate-500">Require PIN confirmation before withdrawals, wallet edits, or price changes.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHighRiskPinRequired((v) => !v)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap ${
                      highRiskPinRequired
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-white border border-slate-200 text-[#071B3A]'
                    }`}
                  >
                    {highRiskPinRequired ? 'Required' : 'Disabled'}
                  </button>
                </div>

                {/* 5. Security Alert Notifications Toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#F3F6FA] border border-slate-200/80">
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">Security Alert Email Notifications</p>
                    <p className="text-xs text-slate-500">Send Resend email alerts on role changes, withdrawals, and wallet adjustments.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSecurityEmailAlerts((v) => !v)}
                    className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap ${
                      securityEmailAlerts
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-white border border-slate-200 text-[#071B3A]'
                    }`}
                  >
                    {securityEmailAlerts ? 'Alerts On' : 'Alerts Off'}
                  </button>
                </div>

                {/* Existing Lock Admin Session Now Button */}
                <button
                  type="button"
                  onClick={() => {
                    addAudit('Session Locked', 'Locked from Security Center');
                    try {
                      window.sessionStorage.removeItem('xdg_admin_session_pwd');
                    } catch {
                      // ignore
                    }
                    setPin('');
                    setUnlocked(false);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Lock Admin Session Now
                </button>
              </div>

              {/* Change Admin Password */}
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[#071B3A]">Change Admin Password</h3>
                  <p className="text-xs text-slate-500">
                    Update the master password used to unlock the Admin Portal and verify high-risk actions.
                  </p>
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (newPwd.trim() !== confirmNewPwd.trim()) {
                      showToast('err', 'New passwords do not match');
                      return;
                    }
                    if (newPwd.trim().length < 8) {
                      showToast('err', 'New password must be at least 8 characters');
                      return;
                    }
                    setChangingPwd(true);
                    const res = await fetch('/api/admin/security/password', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                      body: JSON.stringify({
                        currentPassword: currentPwd.trim(),
                        newPassword: newPwd.trim(),
                      }),
                    });
                    setChangingPwd(false);
                    const data = await res.json().catch(() => ({}));
                    if (res.ok) {
                      setPin(newPwd.trim());
                      setCurrentPwd('');
                      setNewPwd('');
                      setConfirmNewPwd('');
                      showToast('ok', 'Admin password updated successfully');
                      addAudit('ADMIN_PASSWORD_CHANGED', 'Updated master admin password');
                      void loadConsoleData(newPwd.trim());
                    } else {
                      showToast('err', data.error || 'Failed to update password');
                    }
                  }}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs"
                >
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Current Password</label>
                    <input
                      type={showChangePwd ? 'text' : 'password'}
                      value={currentPwd}
                      onChange={(e) => setCurrentPwd(e.target.value)}
                      placeholder="Current password"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 font-mono text-[#071B3A]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">New Password</label>
                    <input
                      type={showChangePwd ? 'text' : 'password'}
                      value={newPwd}
                      onChange={(e) => setNewPwd(e.target.value)}
                      placeholder="Min 8 characters"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 font-mono text-[#071B3A]"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Confirm New Password</label>
                    <input
                      type={showChangePwd ? 'text' : 'password'}
                      value={confirmNewPwd}
                      onChange={(e) => setConfirmNewPwd(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 font-mono text-[#071B3A]"
                      required
                    />
                  </div>
                  <div className="sm:col-span-3 flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={changingPwd}
                      className="px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
                    >
                      {changingPwd ? 'Updating...' : 'Update Admin Password'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowChangePwd((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 border border-slate-200 text-[#071B3A] text-xs font-bold whitespace-nowrap"
                    >
                      {showChangePwd ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      {showChangePwd ? 'Hide Passwords' : 'Show Passwords'}
                    </button>
                  </div>
                </form>
              </div>

              {/* 4. Recent Admin Login & Security Events */}
              <div className="rounded-[24px] bg-white border border-slate-200/80 shadow-xs p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-[#071B3A]">Recent Login &amp; Security Events</h3>
                <div className="divide-y divide-slate-100 text-xs">
                  {(dbAuditLogs.length > 0 ? dbAuditLogs : auditLogs)
                    .filter((entry) =>
                      /LOCK|2FA|ROLE|WALLET|WITHDRAWAL|SECURITY|SESSION|INITIALIZED|PRICING|PASSWORD/i.test(entry.action)
                    )
                    .slice(0, 15)
                    .map((entry) => (
                      <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-[#071B3A]">{entry.action}</p>
                          <p className="text-slate-500">
                            {'detail' in entry
                              ? `console-admin • ${entry.detail}`
                              : `${entry.actor_email || 'admin'} • ${entry.reason || entry.target_id || ''}`}
                          </p>
                        </div>
                        <span className="font-mono text-slate-400 shrink-0 slashed-zero">
                          {'time' in entry
                            ? entry.time
                            : new Date(entry.created_at).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                        </span>
                      </div>
                    ))}
                </div>
              </div>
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

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Admin Navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 backdrop-blur-xl border-t px-2 py-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] ${
          darkMode ? 'bg-[#0B1730]/95 border-slate-800' : 'bg-white/95 border-slate-200/80'
        }`}
      >
        <div className="grid grid-cols-5 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] font-bold whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#1677FF] bg-[#1677FF]/10'
                    : darkMode
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-[#071B3A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate max-w-full">{item.id === 'pricing' ? 'Pricing' : item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="absolute top-1 right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-[#1677FF] text-white text-[9px] font-extrabold flex items-center justify-center">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>
      {dispatchModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071B3A]/50 backdrop-blur-xs">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setDispatching(true);
              const res = await fetch('/api/admin/orders/dispatch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'x-admin-pin': pin },
                body: JSON.stringify({
                  bundleId: dispatchBundleId,
                  phone: dispatchPhone,
                  reason: dispatchReason,
                }),
              });
              setDispatching(false);
              const data = await res.json().catch(() => ({}));
              if (res.ok && data.order) {
                showToast('ok', `Dispatched ${data.order.bundleTitle} (${data.order.reference})`);
                setDispatchModalOpen(false);
                setDispatchPhone('');
                setDispatchReason('');
                void loadConsoleData(pin);
              } else {
                showToast('err', data.error || 'Manual dispatch failed');
              }
            }}
            className="w-full max-w-md rounded-[28px] bg-white border border-slate-200/80 shadow-2xl p-6 space-y-4 text-[#071B3A]"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold">Manual Data Dispatch</h2>
                <p className="text-xs text-slate-500">Dispatch directly via Bundle Server Stock Wallet.</p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchModalOpen(false)}
                className="w-8 h-8 rounded-xl border border-slate-200 text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Bundle Package</label>
                <select
                  value={dispatchBundleId}
                  onChange={(e) => setDispatchBundleId(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                >
                  {BUNDLES.filter((b) => b.category === 'non_expiry_data' || b.category === 'result_checker').map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.networkLabel} — {b.volumeLabel} ({formatGHS(b.agentPrice)})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Recipient Phone Number</label>
                <input
                  type="tel"
                  value={dispatchPhone}
                  onChange={(e) => setDispatchPhone(e.target.value)}
                  placeholder="024XXXXXXX"
                  className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 font-mono slashed-zero text-[#071B3A]"
                  required
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Note / Reason (optional)</label>
                <input
                  type="text"
                  value={dispatchReason}
                  onChange={(e) => setDispatchReason(e.target.value)}
                  placeholder="e.g. Compensation / offline MoMo order"
                  className="w-full h-10 px-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-[#071B3A]"
                />
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={dispatching}
                className="flex-1 h-11 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap"
              >
                {dispatching ? 'Dispatching...' : 'Dispatch Bundle Now'}
              </button>
              <button
                type="button"
                onClick={() => setDispatchModalOpen(false)}
                className="h-11 px-5 rounded-full bg-[#F3F6FA] hover:bg-slate-200 text-[#071B3A] text-xs font-bold whitespace-nowrap"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-5 right-4 z-50 px-4 py-2.5 rounded-full shadow-lg text-xs font-bold text-white ${
            toast.type === 'ok' ? 'bg-[#16A34A]' : 'bg-rose-600'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}