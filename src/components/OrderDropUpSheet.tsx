'use client';

import { useMemo, useRef, useState } from 'react';
import {
  X,
  Wallet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Search,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  calculateCustomerFeeCheckout,
  formatGHS,
  isValidGhanaPhone,
  normalizeGhanaPhone,
  type DataBundle,
  type DataOrder,
} from '@/lib/store';
import { downloadOrderReceipt } from '@/components/TrackOrderModal';
import { pushAppNotification } from '@/components/NotificationBell';

interface VerifyResult {
  eligible: boolean;
  normalized: string;
  network: string | null;
  headline: string;
  message: string;
  tip: string;
}

interface OrderDropUpSheetProps {
  bundle: DataBundle | null;
  tier: 'retail' | 'agent';
  walletBalance: number;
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

export function OrderDropUpSheet({
  bundle,
  tier,
  walletBalance,
  onClose,
  onWalletUpdate,
  onTrackOrder,
}: OrderDropUpSheetProps) {
  const [customerName, setCustomerName] = useState<string>(() => getStoredCustomerName());
  const [isReturningBuyer] = useState<boolean>(() => Boolean(getStoredCustomerName()));
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<'wallet' | 'momo'>(tier === 'agent' ? 'wallet' : 'momo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

  // Automatic inline number verification
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);
  const verifyAbortRef = useRef<AbortController | null>(null);

  const unitPrice = useMemo(() => {
    if (!bundle) return 0;
    return tier === 'agent'
      ? Math.min(bundle.agentPrice, bundle.promoPrice ?? bundle.agentPrice)
      : (bundle.promoPrice ?? bundle.retailPrice);
  }, [bundle, tier]);

  const feeBreakdown = useMemo(() => calculateCustomerFeeCheckout(unitPrice), [unitPrice]);

  if (!bundle) return null;

  async function runAutoVerify(rawValue: string) {
    const normalized = normalizeGhanaPhone(rawValue);
    if (!isValidGhanaPhone(normalized)) {
      setVerifyResult(null);
      setVerifying(false);
      return;
    }

    if (verifyAbortRef.current) {
      verifyAbortRef.current.abort();
    }
    const controller = new AbortController();
    verifyAbortRef.current = controller;

    setVerifying(true);
    setVerifyResult(null);
    setError(null);

    try {
      const res = await fetch('/api/verify-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: normalized }),
        signal: controller.signal,
      });
      const data = await res.json();
      if (!controller.signal.aborted && res.ok) {
        setVerifyResult(data as VerifyResult);
      }
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        setVerifyResult(null);
      }
    } finally {
      if (!controller.signal.aborted) {
        setVerifying(false);
      }
    }
  }

  function handlePhoneChange(val: string) {
    setPhone(val);
    setError(null);
    const digits = val.replace(/\D/g, '');
    if (digits.length >= 10) {
      void runAutoVerify(val);
    } else {
      if (verifyAbortRef.current) verifyAbortRef.current.abort();
      setVerifying(false);
      setVerifyResult(null);
    }
  }

  const isNumberVerified = Boolean(verifyResult?.eligible);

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
      setError('Enter a valid 10-digit Ghana mobile number (e.g. 0241234567).');
      return;
    }

    if (!isNumberVerified) {
      setError('Please wait for the recipient number to verify before purchasing.');
      return;
    }

    setSubmitting(true);
    try {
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
      if (data.order) {
        pushAppNotification({
          title: `Order ${data.order.reference} Submitted`,
          body: `${data.order.bundleTitle} for ${data.order.phone} (${data.order.status})`,
          time: 'Just now',
          type: 'order',
        });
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#071B3A]/60 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dropup-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md max-h-[92svh] flex flex-col rounded-t-[28px] sm:rounded-[26px] bg-white/95 backdrop-blur-xl text-[#071B3A] shadow-[0_24px_60px_rgba(7,27,58,0.28)] border border-slate-200/80 overflow-hidden animate-sheet-up">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#071B3A]">
          <span className="w-10 h-1 rounded-full bg-white/30" />
        </div>

        <div className="px-5 py-4 bg-[#071B3A] text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#00D9FF]">
              {bundle.networkLabel} &bull; {bundle.validity} &bull; {tier}
            </p>
            <h2 id="dropup-sheet-title" className="font-extrabold text-lg truncate">
              {bundle.volumeLabel} &mdash; {formatGHS(unitPrice)}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdOrder ? (
          <div className="p-6 text-center space-y-4 overflow-y-auto">
            <div className="w-14 h-14 rounded-full bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-[#16A34A]">
                {createdOrder.status}
              </p>
              <h3 className="text-xl font-extrabold text-[#071B3A] mt-0.5">
                Order Submitted
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {createdOrder.customerName ? `${createdOrder.customerName} • ` : ''}
                Ref:{' '}
                <span className="font-mono font-bold text-[#071B3A] slashed-zero">
                  {createdOrder.reference}
                </span>{' '}
                &bull; To:{' '}
                <span className="font-mono font-semibold slashed-zero">
                  {createdOrder.phone}
                </span>
              </p>
            </div>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => downloadOrderReceipt(createdOrder)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-sm font-bold whitespace-nowrap transition-all active:scale-[0.98]"
              >
                <Download className="w-4 h-4" />
                Download Receipt
              </button>
              <div className="grid grid-cols-2 gap-2">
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
          <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4">
            {/* Customer Name */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#1677FF]" />
                  Your Name
                </label>
                <span className="text-[11px] font-medium text-slate-400">
                  {isReturningBuyer ? 'Saved for receipts' : 'First-time purchase'}
                </span>
              </div>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Kwesi Gyan"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-[#F3F6FA]/60"
                required
              />
            </div>

            {/* Recipient Phone Number with Auto-Verify */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Recipient Number
                </label>
                <span className="text-[11px] font-medium text-slate-400">
                  Auto-verifies 10 digits
                </span>
              </div>
              <input
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                placeholder="024 000 0000"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero bg-[#F3F6FA]/60"
                required
              />
            </div>

            {verifying && (
              <div className="space-y-1.5">
                <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full w-1/3 bg-[#1677FF] rounded-full animate-vm-slide" />
                </div>
                <p className="text-xs text-slate-500 text-center">
                  Verifying recipient number...
                </p>
              </div>
            )}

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

            {/* Payment Method */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
                Payment Method
              </label>

              <button
                type="button"
                onClick={() => setMethod('momo')}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                  method === 'momo'
                    ? 'border-[#1677FF] bg-[#1677FF]/5'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Smartphone className="w-4 h-4 text-[#1677FF] shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">Paystack / MTN MoMo</p>
                    <p className="text-xs text-slate-500 tabular-nums slashed-zero">
                      Includes {formatGHS(feeBreakdown.gatewayFee)} gateway fee
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#1677FF] whitespace-nowrap">
                  {formatGHS(feeBreakdown.totalPaid)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMethod('wallet')}
                className={`w-full p-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                  method === 'wallet'
                    ? 'border-[#1677FF] bg-[#1677FF]/5'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Wallet className="w-4 h-4 text-[#071B3A] shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-[#071B3A]">Agent Wallet</p>
                    <p className="text-xs text-slate-500 tabular-nums slashed-zero">
                      Bal: {formatGHS(walletBalance)} &bull; 0% fee
                    </p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#16A34A] whitespace-nowrap">
                  {formatGHS(unitPrice)}
                </span>
              </button>
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || verifying || !isNumberVerified}
              className="w-full py-3.5 px-5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 shadow-md shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing Order...
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  {isNumberVerified
                    ? `Pay ${formatGHS(method === 'momo' ? feeBreakdown.totalPaid : feeBreakdown.unitPrice)}`
                    : 'Enter 10-Digit Number to Verify'}
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}