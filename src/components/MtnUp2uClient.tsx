'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Zap,
  Sparkles,
  Search,
  RotateCcw,
  PhoneCall,
  CheckCircle2,
  AlertTriangle,
  Wallet,
  Smartphone,
  X,
  Loader2,
  Download,
} from 'lucide-react';
import {
  BUNDLES,
  PROMO_UNTIL,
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
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

  const [delivery, setDelivery] = useState<DeliveryStatus | null>(null);
  const [loadingDelivery, setLoadingDelivery] = useState(false);

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyPhone, setVerifyPhone] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  const promoDateLabel = useMemo(() => {
    try {
      return new Date(PROMO_UNTIL).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        timeZone: 'Africa/Accra',
      });
    } catch {
      return '31 December';
    }
  }, []);

  const refreshDelivery = useCallback(async () => {
    setLoadingDelivery(true);
    try {
      const res = await fetch('/api/delivery-status', { cache: 'no-store' });
      if (res.ok) {
        setDelivery((await res.json()) as DeliveryStatus);
      }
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
        if (res.ok && active) {
          setDelivery((await res.json()) as DeliveryStatus);
        }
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

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setVerifyError(null);
    setVerifyResult(null);
    if (!verifyPhone.trim()) {
      setVerifyError('Please enter an MTN phone number.');
      return;
    }

    setVerifying(true);
    try {
      const res = await fetch('/api/verify-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: verifyPhone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(data.error || 'Could not complete the check. Please try again.');
      } else {
        setVerifyResult(data as VerifyResult);
        if (data.eligible && data.normalized) {
          setPhone(data.normalized);
        }
      }
    } catch {
      setVerifyError('Could not complete the check. Please try again.');
    } finally {
      setVerifying(false);
    }
  }

  function handleContinue(e: React.FormEvent) {
    e.preventDefault();
    setOrderError(null);
    setCreatedOrder(null);
    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setOrderError('Enter a valid 10-digit MTN number (e.g. 024 000 0000).');
      return;
    }
    setPayModalOpen(true);
  }

  async function handleConfirmOrder() {
    setOrderError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalizeGhanaPhone(phone),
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
      <section className="bg-[#071B3A] circuit-bg text-white border-b border-[#145DA0]/40">
        <div className="max-w-6xl mx-auto px-4 py-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1677FF] text-white text-xs font-extrabold whitespace-nowrap">
                <Zap className="w-3.5 h-3.5 text-[#00D9FF] fill-current" />
                MTN Up2U
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#00D9FF] text-[#071B3A] text-xs font-black whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5" />
                Promo until {promoDateLabel}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setVerifyPhone(phone);
                  setVerifyError(null);
                  setVerifyResult(null);
                  setVerifyOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#145DA0]/60 hover:bg-[#145DA0] text-xs font-semibold text-white whitespace-nowrap transition-colors"
              >
                <PhoneCall className="w-3.5 h-3.5 text-[#00D9FF]" />
                Verify a number
              </button>
              <button
                type="button"
                onClick={() => {
                  setTrackRef('');
                  setTrackOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-xs font-semibold text-white whitespace-nowrap transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                Track Order
              </button>
            </div>
          </div>

          <div className="max-w-2xl space-y-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Express DataGh &mdash; MTN Up2U Direct
            </h1>
            <p className="text-sm text-slate-300">
              Automated group-share delivery to any eligible MTN Ghana line 24/7.
            </p>
          </div>

          <div className="rounded-2xl bg-white/5 border border-[#145DA0]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#16A34A] text-white text-xs font-bold whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-full bg-white" />
                Fast
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-white">
                  {delivery
                    ? delivery.headline
                    : 'Deliveries are blazing fast! Your order should arrive within minutes.'}
                </p>
                <p className="text-xs font-normal text-slate-300 mt-0.5">
                  {delivery
                    ? `${delivery.detail} • Checked ${delivery.checkedAt} GMT`
                    : 'Group Share API • Active'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshDelivery}
              disabled={loadingDelivery}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 whitespace-nowrap self-start sm:self-center transition-colors"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${loadingDelivery ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">1. Select MTN Bundle</h2>
            <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200">
              <button
                type="button"
                onClick={() => setTier('retail')}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                  tier === 'retail' ? 'bg-[#071B3A] text-white' : 'text-slate-600'
                }`}
              >
                Retail
              </button>
              <button
                type="button"
                onClick={() => setTier('agent')}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap ${
                  tier === 'agent' ? 'bg-[#1677FF] text-white' : 'text-slate-600'
                }`}
              >
                Agent
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {mtnBundles.map((bundle) => {
              const isSelected = selected.id === bundle.id;
              const price = getPrice(bundle);
              return (
                <button
                  key={bundle.id}
                  type="button"
                  onClick={() => setSelected(bundle)}
                  className={`p-4 rounded-2xl border text-left transition-colors flex flex-col justify-between gap-3 ${
                    isSelected
                      ? 'bg-[#071B3A] text-white border-[#071B3A] shadow-md'
                      : 'bg-white text-[#071B3A] border-slate-200 hover:border-[#1677FF]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-extrabold whitespace-nowrap ${
                        isSelected
                          ? 'bg-[#00D9FF] text-[#071B3A]'
                          : 'bg-amber-400 text-[#071B3A]'
                      }`}
                    >
                      MTN
                    </span>
                    <span
                      className={`text-xs font-medium whitespace-nowrap ${
                        isSelected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {bundle.validity}
                    </span>
                  </div>

                  <div>
                    <p className="text-2xl font-extrabold tabular-nums slashed-zero">
                      {bundle.volumeLabel}
                    </p>
                    <p
                      className={`text-sm font-bold tabular-nums slashed-zero mt-1 ${
                        isSelected ? 'text-[#00D9FF]' : 'text-[#1677FF]'
                      }`}
                    >
                      {formatGHS(price)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleContinue}
          className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-lg font-extrabold">2. MTN Number</h2>
            <span className="px-2.5 py-1 rounded-lg bg-[#071B3A] text-[#00D9FF] text-xs font-extrabold tabular-nums slashed-zero whitespace-nowrap">
              {selected.volumeLabel} &bull; {formatGHS(activePrice)}
            </span>
          </div>

          <div>
            <label className="block text-sm font-semibold mb-1.5">MTN number</label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="024 000 0000"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero"
              required
            />
            <div className="flex items-center justify-between mt-1.5 text-xs">
              <span className="text-slate-500">10-digit Ghana MTN line</span>
              <button
                type="button"
                onClick={() => {
                  setVerifyPhone(phone);
                  setVerifyError(null);
                  setVerifyResult(null);
                  setVerifyOpen(true);
                }}
                className="font-semibold text-[#1677FF] hover:underline"
              >
                Check line first
              </button>
            </div>
          </div>

          {orderError && !payModalOpen && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{orderError}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 px-4 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap transition-colors"
          >
            Pay for {selected.volumeLabel}
          </button>

          <div className="text-center">
            <Link href="/buy" className="text-xs font-semibold text-[#145DA0] hover:underline">
              Need Telecel, AirtelTigo, or Bulk SMS?
            </Link>
          </div>
        </form>
      </div>

      {verifyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="verify-title"
        >
          <div className="w-full max-w-md rounded-2xl bg-white text-[#071B3A] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#071B3A] text-white">
              <div>
                <h2 id="verify-title" className="font-bold text-base leading-tight">
                  Verify a number
                </h2>
                <p className="text-xs font-normal text-slate-300">
                  Check if the line can be served
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form onSubmit={handleVerify} className="space-y-2">
                <label className="block text-sm font-medium text-slate-700">MTN number</label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={verifyPhone}
                    onChange={(e) => setVerifyPhone(e.target.value)}
                    placeholder="024 000 0000"
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="px-4 py-2.5 rounded-xl bg-[#071B3A] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    {verifying ? 'Checking...' : 'Check'}
                  </button>
                </div>
              </form>

              {verifying && (
                <div className="space-y-2 py-2">
                  <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full w-1/3 bg-[#00D9FF] rounded-full animate-vm-slide" />
                  </div>
                  <p className="text-sm font-medium text-center text-slate-700">
                    Confirming with the delivery network
                  </p>
                </div>
              )}

              {verifyError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{verifyError}</span>
                </div>
              )}

              {verifyResult && (
                <div
                  className={`p-4 rounded-xl border space-y-2 ${
                    verifyResult.eligible
                      ? 'bg-[#16A34A]/10 border-[#16A34A]/30'
                      : 'bg-amber-50 border-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {verifyResult.eligible ? (
                      <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p
                        className={`text-sm font-bold ${
                          verifyResult.eligible ? 'text-[#16A34A]' : 'text-amber-800'
                        }`}
                      >
                        {verifyResult.headline}
                      </p>
                      <p className="text-xs font-normal text-slate-700 mt-1">
                        {verifyResult.message}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs font-medium text-slate-600 pt-2 border-t border-black/10">
                    {verifyResult.tip}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {payModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mtn-pay-title"
        >
          <div className="w-full max-w-md max-h-[90svh] flex flex-col rounded-2xl bg-white text-[#071B3A] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#071B3A] text-white">
              <div>
                <h2 id="mtn-pay-title" className="font-bold text-base">
                  Select payment method
                </h2>
                <p className="text-xs font-normal text-[#00D9FF] tabular-nums slashed-zero">
                  {selected.volumeLabel} to {normalizeGhanaPhone(phone)} &bull;{' '}
                  {formatGHS(activePrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayModalOpen(false)}
                aria-label="Close"
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createdOrder ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-full bg-[#16A34A]/15 text-[#16A34A] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold">Order Queued ({createdOrder.status})</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Reference:{' '}
                    <span className="font-mono font-bold text-[#071B3A] slashed-zero">
                      {createdOrder.reference}
                    </span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => downloadOrderReceipt(createdOrder)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-sm font-semibold whitespace-nowrap transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Receipt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayModalOpen(false);
                      setTrackRef(createdOrder.reference);
                      setTrackOpen(true);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#071B3A] text-white text-sm font-semibold whitespace-nowrap"
                  >
                    Track Order
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 overflow-y-auto space-y-4">
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setMethod('wallet')}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      method === 'wallet'
                        ? 'border-[#1677FF] bg-[#1677FF]/5'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Wallet className="w-5 h-5 text-[#071B3A] shrink-0" />
                      <div>
                        <p className="text-sm font-bold">Agent Wallet</p>
                        <p className="text-xs font-medium text-slate-500 tabular-nums slashed-zero">
                          Balance: {formatGHS(walletBalance)} &bull; 0% Fee
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-[#16A34A] bg-[#16A34A]/15 px-2 py-0.5 rounded-md whitespace-nowrap">
                      No fee
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethod('momo')}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      method === 'momo'
                        ? 'border-[#1677FF] bg-[#1677FF]/5'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Smartphone className="w-5 h-5 text-[#1677FF] shrink-0" />
                      <div>
                        <p className="text-sm font-bold">Paystack / MTN MoMo</p>
                        <p className="text-xs font-medium text-slate-500 tabular-nums slashed-zero">
                          Gateway fee ({formatGHS(feeBreakdown.gatewayFee)}) paid at checkout
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-white bg-[#1677FF] px-2 py-0.5 rounded-md whitespace-nowrap">
                      Instant
                    </span>
                  </button>
                </div>

                {orderError && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{orderError}</span>
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPayModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmOrder}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 transition-colors"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Processing...
                      </>
                    ) : method === 'wallet' ? (
                      `Pay ${formatGHS(feeBreakdown.unitPrice)} from Wallet`
                    ) : (
                      `Pay ${formatGHS(feeBreakdown.totalPaid)} with MoMo`
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <TrackOrderModal
        key={trackRef || 'default'}
        open={trackOpen}
        onClose={() => setTrackOpen(false)}
        initialReference={trackRef}
      />
    </div>
  );
}