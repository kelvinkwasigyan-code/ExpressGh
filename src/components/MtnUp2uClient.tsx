'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Smartphone,
  Loader2,
  Download,
  Search,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  BUNDLES,
  calculateCustomerFeeCheckout,
  formatGHS,
  getWalletBalance,
  isValidGhanaPhone,
  normalizeGhanaPhone,
  type DataBundle,
  type DataOrder,
} from '@/lib/store';
import { TrackOrderModal, downloadOrderReceipt } from '@/components/TrackOrderModal';

interface DeliveryStatus {
  network: string;
  status: 'fast' | 'steady' | 'delayed';
  headline: string;
  detail: string;
  checkedAt: string;
}

interface VerifyResult {
  eligible: boolean;
  normalized: string;
  network: string | null;
  headline: string;
  message: string;
  tip: string;
}

export function MtnUp2uClient() {
  const mtnBundles = useMemo(
    () => BUNDLES.filter((b) => b.network === 'YELLO' && b.category === 'non_expiry_data'),
    []
  );
  const [tier, setTier] = useState<'retail' | 'agent'>('retail');
  const [selected, setSelected] = useState<DataBundle>(mtnBundles[0]);
  const [phone, setPhone] = useState('');
  const [walletBalance, setWalletBalance] = useState(() => getWalletBalance());
  const [method, setMethod] = useState<'wallet' | 'momo'>('momo');
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

  const [delivery, setDelivery] = useState<DeliveryStatus | null>(null);
  const [loadingDelivery, setLoadingDelivery] = useState(false);

  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  const refreshDelivery = useCallback(async () => {
    setLoadingDelivery(true);
    try {
      const res = await fetch('/api/delivery-status', { cache: 'no-store' });
      if (res.ok) setDelivery((await res.json()) as DeliveryStatus);
    } catch {
      // ignore
    } finally {
      setLoadingDelivery(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/delivery-status', { cache: 'no-store' });
        if (res.ok && active) setDelivery((await res.json()) as DeliveryStatus);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  function getPrice(b: DataBundle) {
    return tier === 'agent'
      ? Math.min(b.agentPrice, b.promoPrice ?? b.agentPrice)
      : (b.promoPrice ?? b.retailPrice);
  }

  const activePrice = getPrice(selected);
  const feeBreakdown = useMemo(() => calculateCustomerFeeCheckout(activePrice), [activePrice]);

  async function handleVerifyInline() {
    setVerifyError(null);
    setVerifyResult(null);
    if (!phone.trim()) {
      setVerifyError('Enter an MTN number above to verify.');
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch('/api/verify-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(data.error || 'Could not complete check.');
      } else {
        setVerifyResult(data as VerifyResult);
        if (data.eligible && data.normalized) {
          setPhone(data.normalized);
        }
      }
    } catch {
      setVerifyError('Could not complete check. Please try again.');
    } finally {
      setVerifying(false);
    }
  }

  async function handleConfirmOrder(e: React.FormEvent) {
    e.preventDefault();
    setOrderError(null);
    setCreatedOrder(null);

    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setOrderError('Enter a valid 10-digit MTN number (e.g. 024 000 0000).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalized,
          bundleId: selected.id,
          method,
          tier,
        }),
      });
      const data = await res.json();
      if (typeof data.walletBalance === 'number') {
        setWalletBalance(data.walletBalance);
      }
      if (!res.ok) {
        setOrderError(data.error || 'Failed to place order.');
        return;
      }
      setCreatedOrder(data.order || null);
    } catch {
      setOrderError('Network error while placing order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Compact Status Strip */}
        <div className="rounded-full bg-white/85 backdrop-blur-xl border border-slate-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-sm shadow-[#071B3A]/5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#16A34A]/15 text-[#16A34A] font-bold text-xs whitespace-nowrap">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              MTN Portal: Fast
            </span>
            <p className="text-slate-600 truncate">
              {delivery
                ? `${delivery.headline} (${delivery.checkedAt} GMT)`
                : 'Deliveries are arriving within minutes.'}
            </p>
          </div>
          <button
            type="button"
            onClick={refreshDelivery}
            disabled={loadingDelivery}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1677FF] hover:underline whitespace-nowrap"
          >
            <RotateCcw className={`w-3.5 h-3.5 ${loadingDelivery ? 'animate-spin' : ''}`} />
            Refresh status
          </button>
        </div>

        {/* Clean Title Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
              MTN Up2U Direct
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Verify any MTN line inline and send non-expiry bundles instantly.
            </p>
          </div>

          <div className="inline-flex p-1 rounded-full bg-slate-200/75 border border-slate-200/80 self-start">
            <button
              type="button"
              onClick={() => setTier('retail')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                tier === 'retail'
                  ? 'bg-white text-[#071B3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              Retail Buyer
            </button>
            <button
              type="button"
              onClick={() => setTier('agent')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                tier === 'agent'
                  ? 'bg-white text-[#1677FF] shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              Agent Rates
            </button>
          </div>
        </div>

        {/* 2-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Bundle Grid */}
          <div className="lg:col-span-7 xl:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {mtnBundles.map((bundle) => {
              const isSelected = selected.id === bundle.id;
              const price = getPrice(bundle);
              return (
                <button
                  key={bundle.id}
                  type="button"
                  onClick={() => {
                    setSelected(bundle);
                    setCreatedOrder(null);
                    setOrderError(null);
                  }}
                  className={`p-4 rounded-[20px] border text-left transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-3 bg-[#FFCC00] text-[#071B3A] border-[#E6B800] hover:bg-[#F5C400] ${
                    isSelected
                      ? 'ring-2 ring-[#071B3A] ring-offset-2 ring-offset-[#F3F6FA] shadow-lg shadow-amber-500/25'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#071B3A]/80">
                      MTN
                    </span>
                    {isSelected ? (
                      <span className="w-5 h-5 rounded-full bg-[#071B3A] text-[#FFCC00] flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-[#071B3A]/75">
                        {bundle.validity}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="text-xl sm:text-2xl font-extrabold text-[#071B3A] tabular-nums slashed-zero">
                      {bundle.volumeLabel}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#071B3A]/15 flex items-baseline justify-between gap-2">
                    <span className="text-sm sm:text-base font-extrabold text-[#071B3A] tabular-nums slashed-zero">
                      {formatGHS(price)}
                    </span>
                    {bundle.promoPrice !== null && tier === 'retail' && (
                      <span className="text-[11px] font-medium text-[#071B3A]/65 line-through tabular-nums slashed-zero">
                        {formatGHS(bundle.retailPrice)}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Checkout & Inline Line Verifier */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 shadow-[0_12px_40px_rgba(7,27,58,0.08)] lg:sticky lg:top-20 overflow-hidden">
            <div className="px-5 py-4 bg-[#071B3A] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00D9FF]">
                  MTN Up2U Checkout
                </p>
                <h2 className="font-bold text-base truncate">{selected.title}</h2>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-xs font-extrabold tabular-nums slashed-zero whitespace-nowrap">
                {formatGHS(activePrice)}
              </span>
            </div>

            {createdOrder ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#16A34A]">
                    {createdOrder.status}
                  </p>
                  <h3 className="text-lg font-extrabold text-[#071B3A] mt-0.5">Order Submitted</h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Ref:{' '}
                    <span className="font-mono font-bold text-[#071B3A] slashed-zero">
                      {createdOrder.reference}
                    </span>
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => downloadOrderReceipt(createdOrder)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-sm font-bold whitespace-nowrap transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Receipt
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTrackRef(createdOrder.reference);
                        setTrackOpen(true);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#071B3A] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      <Search className="w-3.5 h-3.5 text-[#00D9FF]" />
                      Track Status
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCreatedOrder(null);
                        setPhone('');
                        setVerifyResult(null);
                      }}
                      className="py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-[#071B3A] hover:bg-slate-50 whitespace-nowrap"
                    >
                      New Order
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleConfirmOrder} className="p-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wide text-slate-600">
                      MTN Number
                    </label>
                    <button
                      type="button"
                      onClick={handleVerifyInline}
                      disabled={verifying}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#1677FF] hover:underline whitespace-nowrap"
                    >
                      <PhoneCall className="w-3 h-3" />
                      {verifying ? 'Checking...' : 'Verify line'}
                    </button>
                  </div>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      setVerifyResult(null);
                      setVerifyError(null);
                    }}
                    placeholder="024 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero bg-[#F3F6FA]/50"
                    required
                  />
                </div>

                {verifying && (
                  <div className="space-y-1.5">
                    <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-full w-1/3 bg-[#00D9FF] rounded-full animate-vm-slide" />
                    </div>
                    <p className="text-xs text-slate-500 text-center">
                      Confirming with delivery network...
                    </p>
                  </div>
                )}

                {verifyError && (
                  <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                    {verifyError}
                  </div>
                )}

                {verifyResult && (
                  <div
                    className={`p-3 rounded-xl border text-xs space-y-1 ${
                      verifyResult.eligible
                        ? 'bg-[#16A34A]/10 border-[#16A34A]/30 text-[#071B3A]'
                        : 'bg-amber-50 border-amber-200 text-amber-900'
                    }`}
                  >
                    <p className="font-bold">{verifyResult.headline}</p>
                    <p className="text-slate-600">{verifyResult.tip}</p>
                  </div>
                )}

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
                      {formatGHS(activePrice)}
                    </span>
                  </button>
                </div>

                {orderError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{orderError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 shadow-md shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Order...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      Pay{' '}
                      {formatGHS(
                        method === 'momo' ? feeBreakdown.totalPaid : feeBreakdown.unitPrice
                      )}
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <TrackOrderModal
        key={trackRef || 'default'}
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        initialReference={trackRef}
      />
    </div>
  );
}