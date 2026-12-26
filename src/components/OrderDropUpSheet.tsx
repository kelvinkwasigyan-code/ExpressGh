'use client';

import { useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  X,
  Wallet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Search,
  Check,
  User,
} from 'lucide-react';
import {
  calculateCustomerFeeCheckout,
  formatGHS,
  isValidGhanaPhone,
  normalizeGhanaPhone,
  type DataBundle,
  type DataOrder,
  type NetworkId,
} from '@/lib/store';
import { downloadOrderReceipt } from '@/components/TrackOrderModal';

interface VerifyResult {
  eligible: boolean;
  normalized: string;
  network: string | null;
  headline: string;
  message: string;
  tip: string;
}

export interface AgentStoreContext {
  agentId: string;
  storeName: string;
  storeSlug: string;
  storeLogo?: string | null;
  supportWhatsapp?: string | null;
}

interface OrderDropUpSheetProps {
  bundle: DataBundle | null;
  tier: 'retail' | 'agent';
  walletBalance: number;
  agentStore?: AgentStoreContext;
  onClose: () => void;
  onWalletUpdate: (newBalance: number) => void;
  onTrackOrder: (reference: string) => void;
}

function getStoredCustomerName(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem('xdg_customer_name') || '';
  } catch {
    return '';
  }
}

const NETWORK_BADGE_STYLE: Record<NetworkId, { pill: string; border: string; accentBtn: string }> = {
  YELLO: {
    pill: 'bg-[#FFCC00] text-[#071B3A]',
    border: 'border-[#FFCC00]/60',
    accentBtn: 'bg-[#FFCC00] hover:bg-[#F0C000] text-[#071B3A]',
  },
  TELECEL: {
    pill: 'bg-[#D91E2A] text-white',
    border: 'border-[#D91E2A]/40',
    accentBtn: 'bg-[#D91E2A] hover:bg-[#B81620] text-white',
  },
  AIRTELTIGO: {
    pill: 'bg-[#145DA0] text-white',
    border: 'border-[#1677FF]/40',
    accentBtn: 'bg-[#1677FF] hover:bg-[#145DA0] text-white',
  },
  OTHER: {
    pill: 'bg-[#071B3A] text-[#00D9FF]',
    border: 'border-[#145DA0]/40',
    accentBtn: 'bg-[#071B3A] hover:bg-[#145DA0] text-white',
  },
};

const CONFETTI_PARTICLES: { tx: string; ty: string; rot: string; color: string; size: string }[] = [
  { tx: '-54px', ty: '-48px', rot: '120deg', color: 'bg-[#D91E2A]', size: 'w-2 h-2 rounded-xs' },
  { tx: '56px', ty: '-44px', rot: '-140deg', color: 'bg-[#FFCC00]', size: 'w-2.5 h-2 rounded-full' },
  { tx: '-64px', ty: '8px', rot: '90deg', color: 'bg-[#16A34A]', size: 'w-2 h-2 rounded-full' },
  { tx: '64px', ty: '12px', rot: '-90deg', color: 'bg-[#00D9FF]', size: 'w-2 h-2 rounded-xs' },
  { tx: '-38px', ty: '-64px', rot: '180deg', color: 'bg-[#FFCC00]', size: 'w-1.5 h-3 rounded-full' },
  { tx: '36px', ty: '-62px', rot: '-160deg', color: 'bg-[#D91E2A]', size: 'w-1.5 h-3 rounded-full' },
  { tx: '-48px', ty: '46px', rot: '145deg', color: 'bg-[#00D9FF]', size: 'w-2 h-2 rounded-xs' },
  { tx: '48px', ty: '44px', rot: '-115deg', color: 'bg-[#16A34A]', size: 'w-2.5 h-2 rounded-full' },
  { tx: '0px', ty: '-72px', rot: '45deg', color: 'bg-[#16A34A]', size: 'w-2 h-2 rounded-xs' },
  { tx: '-18px', ty: '-58px', rot: '-60deg', color: 'bg-[#1677FF]', size: 'w-2 h-2 rounded-full' },
  { tx: '20px', ty: '-58px', rot: '75deg', color: 'bg-[#FFCC00]', size: 'w-2 h-2 rounded-xs' },
  { tx: '0px', ty: '60px', rot: '180deg', color: 'bg-[#D91E2A]', size: 'w-2 h-2 rounded-full' },
];

export function OrderDropUpSheet({
  bundle,
  tier,
  walletBalance,
  agentStore,
  onClose,
  onWalletUpdate,
  onTrackOrder,
}: OrderDropUpSheetProps) {
  const [customerName, setCustomerName] = useState<string>(() => getStoredCustomerName());
  const [isReturningBuyer] = useState<boolean>(() => Boolean(getStoredCustomerName()));
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<'wallet' | 'momo'>(
    tier === 'agent' && !agentStore ? 'wallet' : 'momo'
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  const unitPrice = useMemo(() => {
    if (!bundle) return 0;
    return tier === 'agent'
      ? Math.min(bundle.agentPrice, bundle.promoPrice ?? bundle.agentPrice)
      : (bundle.promoPrice ?? bundle.retailPrice);
  }, [bundle, tier]);

  const feeBreakdown = useMemo(() => calculateCustomerFeeCheckout(unitPrice), [unitPrice]);

  if (!bundle) return null;

  const netTheme = NETWORK_BADGE_STYLE[bundle.network];
  const payableAmount = method === 'momo' ? feeBreakdown.totalPaid : feeBreakdown.unitPrice;

  async function handleVerifyClick() {
    setError(null);
    setVerifyResult(null);

    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setError('Enter a valid 10-digit number (0XXXXXXXXX) to verify.');
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch('/api/verify-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalized }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete check. Please try again.');
      } else {
        setVerifyResult(data as VerifyResult);
      }
    } catch {
      setError('Could not complete check. Please try again.');
    } finally {
      setVerifying(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!bundle) return;
    setError(null);

    const trimmedName = customerName.trim();
    if (!trimmedName) {
      setError('Please enter your name for your order & receipt.');
      return;
    }

    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setError('Enter a valid 10-digit Ghana mobile number (0XXXXXXXXX).');
      return;
    }

    setSubmitting(true);
    try {
      if (method === 'momo') {
        const now = new Date();
        const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
        const clientRef = `XDG-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;
        const effectiveTier = agentStore ? 'agent' : tier;
        const callbackBase = agentStore
          ? window.location.href.split('?')[0]
          : `${window.location.origin}/store`;
        const initRes = await fetch('/api/paystack/initialize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: 'customer@xpressdatagh.com',
            amountGhs: payableAmount,
            reference: clientRef,
            callbackUrl: callbackBase,
            metadata: {
              customerName: trimmedName,
              phone: normalized,
              bundleId: bundle.id,
              tier: effectiveTier,
              ...(agentStore
                ? {
                    agentId: agentStore.agentId,
                    agentSlug: agentStore.storeSlug,
                    agentName: agentStore.storeName,
                    customUnitPrice: unitPrice,
                  }
                : {}),
            },
          }),
        });
        const initData = await initRes.json().catch(() => ({}));
        if (initRes.ok && initData.authorizationUrl) {
          try {
            window.sessionStorage.setItem(
              'xdg_pending_paystack_order',
              JSON.stringify({
                customerName: trimmedName,
                phone: normalized,
                bundleId: bundle.id,
                tier,
                reference: initData.reference,
              })
            );
          } catch {
            // ignore sessionStorage errors
          }
          window.location.href = initData.authorizationUrl;
          return;
        }
        if (initRes.status !== 503) {
          setError(initData.error || 'Could not start Paystack checkout.');
          setSubmitting(false);
          return;
        }
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: trimmedName,
          phone: normalized,
          bundleId: bundle.id,
          method,
          tier,
        }),
      });
      const data = await res.json();
      if (typeof data.walletBalance === 'number') {
        onWalletUpdate(data.walletBalance);
      }
      if (!res.ok) {
        setError(data.error || 'Could not complete order. Please try again.');
        return;
      }

      try {
        window.localStorage.setItem('xdg_customer_name', trimmedName);
      } catch {
        // ignore storage errors
      }
      setCreatedOrder(data.order || null);
    } catch {
      setError('Network error while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#071B3A]/55 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dropup-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full sm:max-w-lg max-h-[92svh] flex flex-col rounded-t-[28px] sm:rounded-[28px] bg-white/95 backdrop-blur-2xl text-[#071B3A] shadow-[0_32px_80px_rgba(7,27,58,0.26)] border ${netTheme.border} overflow-hidden animate-sheet-up`}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-[#071B3A] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {createdOrder ? (
          <div className="p-6 sm:p-7 text-center space-y-5 overflow-y-auto animate-tab-enter">
            {/* Animated Payment Success Badge with Festive Sparkle Burst */}
            <div className="relative w-24 h-24 mx-auto flex items-center justify-center">
              {CONFETTI_PARTICLES.map((p, idx) => (
                <span
                  key={idx}
                  aria-hidden="true"
                  className={`absolute ${p.size} ${p.color} animate-confetti-burst`}
                  style={
                    {
                      '--tx': p.tx,
                      '--ty': p.ty,
                      '--rot': p.rot,
                    } as CSSProperties
                  }
                />
              ))}
              <span
                aria-hidden="true"
                className="absolute w-20 h-20 rounded-full bg-[#16A34A]/25 animate-success-ring"
              />
              <div className="relative w-16 h-16 rounded-full bg-[#16A34A] text-white flex items-center justify-center shadow-lg shadow-[#16A34A]/30 animate-success-pop">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#16A34A]">
                Payment Successful &bull; {createdOrder.status}
              </p>
              <h3 className="text-xl font-extrabold text-[#071B3A]">Order Confirmed</h3>
              <p className="text-xs text-slate-500">
                Your bundle is being delivered automatically.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 text-left text-xs space-y-2 tabular-nums slashed-zero">
              {createdOrder.customerName && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer</span>
                  <span className="font-bold text-[#071B3A]">{createdOrder.customerName}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Reference</span>
                <span className="font-mono font-bold text-[#071B3A]">{createdOrder.reference}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Recipient</span>
                <span className="font-mono font-semibold text-[#071B3A]">{createdOrder.phone}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200/80">
                <span className="text-slate-500 font-semibold">Total Paid</span>
                <span className="font-extrabold text-[#16A34A]">{formatGHS(createdOrder.totalPaid)}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => downloadOrderReceipt(createdOrder)}
                className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-sm font-bold whitespace-nowrap shadow-md shadow-[#16A34A]/25 transition-all active:scale-[0.98]"
              >
                <Download className="w-4 h-4" />
                Download Receipt
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onTrackOrder(createdOrder.reference);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-[#071B3A] text-white text-xs font-semibold whitespace-nowrap"
                >
                  <Search className="w-3.5 h-3.5 text-[#00D9FF]" />
                  Track Status
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="py-2.5 px-3 rounded-full border border-slate-300 text-xs font-semibold text-[#071B3A] hover:bg-slate-50 whitespace-nowrap"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-7 overflow-y-auto space-y-4">
            {/* Centered Summary Header */}
            <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1 pr-6">
              <span
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold uppercase tracking-wide ${netTheme.pill}`}
              >
                {bundle.networkLabel}
              </span>
              <h2 id="dropup-sheet-title" className="font-extrabold text-xl tracking-tight text-[#071B3A]">
                {bundle.volumeLabel}
              </h2>
              <span className="text-slate-300">&mdash;</span>
              {bundle.promoPrice !== null && tier === 'retail' && (
                <span className="text-sm font-medium text-slate-400 line-through tabular-nums slashed-zero">
                  {formatGHS(bundle.retailPrice)}
                </span>
              )}
              <span className="text-lg font-extrabold text-[#1677FF] tabular-nums slashed-zero">
                {formatGHS(unitPrice)}
              </span>
            </div>

            {/* Inline Phone Input + Buy Button */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setVerifyResult(null);
                  setError(null);
                }}
                placeholder="0XXXXXXXXX"
                className="flex-1 min-w-0 px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200 text-center sm:text-left text-base font-mono font-semibold text-[#071B3A] placeholder:text-slate-400 slashed-zero"
                required
              />
              <button
                type="submit"
                disabled={submitting}
                className={`px-6 py-3 rounded-2xl text-sm font-extrabold whitespace-nowrap flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.98] disabled:opacity-60 ${netTheme.accentBtn}`}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Buying...
                  </>
                ) : (
                  <>Buy {formatGHS(payableAmount)}</>
                )}
              </button>
            </div>

            {/* Dashed Optional Verify Button */}
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleVerifyClick}
                disabled={verifying}
                className="w-full py-2.5 px-4 rounded-2xl border border-dashed border-amber-500/70 bg-amber-50/70 hover:bg-amber-100/70 text-[#071B3A] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
              >
                {verifying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                    Checking line...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4 text-amber-600 shrink-0" />
                    New number? Verify it can be served first
                  </>
                )}
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                Optional &mdash; takes a few seconds. Skip it if the number already works.
              </p>
            </div>

            {verifyResult && (
              <div
                className={`p-3 rounded-2xl border text-xs space-y-1 animate-tab-enter ${
                  verifyResult.eligible
                    ? 'bg-[#16A34A]/10 border-[#16A34A]/25 text-[#071B3A]'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-1.5 font-bold">
                  {verifyResult.eligible ? (
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span>{verifyResult.headline}</span>
                </div>
                <p className="text-slate-600">{verifyResult.tip}</p>
              </div>
            )}

            {/* Compact Customer Name & Payment Method */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold uppercase tracking-wide text-slate-500 flex items-center gap-1">
                    <User className="w-3 h-3 text-[#1677FF]" />
                    Your Name
                  </label>
                  <span className="text-[11px] text-slate-400">
                    {isReturningBuyer ? 'Saved for receipts' : 'First-time purchase'}
                  </span>
                </div>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Kwesi Gyan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod('momo')}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    method === 'momo'
                      ? 'border-[#1677FF] bg-[#1677FF]/[0.06]'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Smartphone className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071B3A] truncate">Paystack / MoMo</p>
                    <p className="text-[11px] text-slate-500 tabular-nums slashed-zero">
                      {formatGHS(feeBreakdown.totalPaid)}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setMethod('wallet')}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    method === 'wallet'
                      ? 'border-[#1677FF] bg-[#1677FF]/[0.06]'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <Wallet className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071B3A] truncate">Stock API Wallet</p>
                    <p className="text-[11px] text-slate-500 tabular-nums slashed-zero truncate">
                      {tier === 'agent'
                        ? `${formatGHS(walletBalance)} • No deposit needed`
                        : formatGHS(walletBalance)}
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 border border-red-200/80 text-xs font-medium text-red-800">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}