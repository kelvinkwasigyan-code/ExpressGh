'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Search,
  Sparkles,
  Wallet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  X,
  ArrowRight,
  Loader2,
  Package,
  Download,
  UserCheck,
} from 'lucide-react';
import {
  BUNDLES,
  CATEGORY_TABS,
  PROMO_UNTIL,
  calculateCustomerFeeCheckout,
  detectNetworkFromPhone,
  formatGHS,
  getWalletBalance,
  isValidGhanaPhone,
  normalizeGhanaPhone,
  type DataBundle,
  type DataOrder,
  type NetworkId,
  type ProductCategory,
} from '@/lib/store';
import { TrackOrderModal, downloadOrderReceipt } from '@/components/TrackOrderModal';

const NETWORK_TABS: { key: 'ALL' | NetworkId; label: string }[] = [
  { key: 'ALL', label: 'All Networks' },
  { key: 'YELLO', label: 'MTN' },
  { key: 'TELECEL', label: 'Telecel' },
  { key: 'AIRTELTIGO', label: 'AirtelTigo' },
];

const BADGE_STYLE: Record<NetworkId, string> = {
  YELLO: 'bg-amber-400 text-[#071B3A]',
  TELECEL: 'bg-red-600 text-white',
  AIRTELTIGO: 'bg-[#145DA0] text-white',
  OTHER: 'bg-[#071B3A] text-[#00D9FF]',
};

export function BuyPageClient() {
  const [tier, setTier] = useState<'retail' | 'agent'>('retail');
  const [categoryTab, setCategoryTab] = useState<'ALL' | ProductCategory>('ALL');
  const [networkTab, setNetworkTab] = useState<'ALL' | NetworkId>('ALL');
  const [search, setSearch] = useState('');
  const [walletBalance, setWalletBalance] = useState(() => getWalletBalance());
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  const [selectedBundle, setSelectedBundle] = useState<DataBundle | null>(null);
  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<'wallet' | 'momo'>('momo');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BUNDLES.filter((b) => {
      if (categoryTab !== 'ALL' && b.category !== categoryTab) return false;
      if (networkTab !== 'ALL' && b.network !== networkTab) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.networkLabel.toLowerCase().includes(q) ||
        b.volumeLabel.toLowerCase().includes(q)
      );
    });
  }, [categoryTab, networkTab, search]);

  const detectedNetwork = useMemo(() => detectNetworkFromPhone(phone), [phone]);

  function getEffectivePrice(b: DataBundle): number {
    return tier === 'agent'
      ? Math.min(b.agentPrice, b.promoPrice ?? b.agentPrice)
      : (b.promoPrice ?? b.retailPrice);
  }

  const checkoutFeeBreakdown = useMemo(() => {
    if (!selectedBundle) return { unitPrice: 0, gatewayFee: 0, totalPaid: 0 };
    const base =
      tier === 'agent'
        ? Math.min(selectedBundle.agentPrice, selectedBundle.promoPrice ?? selectedBundle.agentPrice)
        : (selectedBundle.promoPrice ?? selectedBundle.retailPrice);
    return calculateCustomerFeeCheckout(base);
  }, [selectedBundle, tier]);

  function openOrderModal(bundle: DataBundle) {
    setSelectedBundle(bundle);
    setError(null);
    setCreatedOrder(null);
    setMethod(tier === 'agent' ? 'wallet' : 'momo');
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedBundle) return;
    setError(null);

    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setError('Enter a valid 10-digit Ghanaian mobile number (e.g. 0241234567).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: normalized,
          bundleId: selectedBundle.id,
          method,
          tier,
        }),
      });
      const data = await res.json();
      if (typeof data.walletBalance === 'number') {
        setWalletBalance(data.walletBalance);
      }
      if (!res.ok) {
        setError(data.error || 'Order failed. Please try again.');
        return;
      }
      setCreatedOrder(data.order || null);
    } catch {
      setError('Network error while processing your order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
      <div className="bg-[#071B3A] text-white border-b border-[#145DA0]/40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#00D9FF] text-[#071B3A] font-black text-xs whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" />
              Promo
            </span>
            <p className="font-medium text-slate-100">
              Promo rates active until <strong className="text-[#00D9FF]">{promoDateLabel}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setTrackRef('');
                setTrackOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#145DA0]/50 hover:bg-[#145DA0] text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#00D9FF]" />
              Track Order
            </button>
            <Link
              href="/mtnup2u"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1677FF] hover:bg-[#145DA0] text-xs font-bold text-white whitespace-nowrap transition-colors"
            >
              MTN Up2U
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
              Express DataGh Storefront
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Data Bundles, Mashup, Bulk SMS, Airtime, WAEC/BECE Checkers, TV &amp; Gift Cards.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="inline-flex p-1 rounded-xl bg-white border border-slate-200 shadow-xs">
              <button
                type="button"
                onClick={() => setTier('retail')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  tier === 'retail'
                    ? 'bg-[#071B3A] text-white'
                    : 'text-slate-600 hover:text-[#071B3A]'
                }`}
              >
                Retail Buyer
              </button>
              <button
                type="button"
                onClick={() => setTier('agent')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  tier === 'agent'
                    ? 'bg-[#1677FF] text-white'
                    : 'text-slate-600 hover:text-[#071B3A]'
                }`}
              >
                <UserCheck className="w-3.5 h-3.5" />
                Agent Tier
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bundle or service..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 bg-white text-sm text-[#071B3A]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setCategoryTab(cat.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap border transition-colors ${
                categoryTab === cat.key
                  ? 'bg-[#071B3A] text-white border-[#071B3A]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {NETWORK_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setNetworkTab(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                networkTab === tab.key
                  ? 'bg-[#1677FF] text-white border-[#1677FF]'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-white border border-slate-200">
            <Package className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="font-semibold text-[#071B3A]">No products match your filter</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((bundle) => {
              const activePrice = getEffectivePrice(bundle);
              return (
                <div
                  key={bundle.id}
                  className="rounded-2xl bg-white border border-slate-200 p-5 flex flex-col justify-between gap-4 shadow-xs hover:border-[#1677FF] transition-colors"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold whitespace-nowrap ${
                          BADGE_STYLE[bundle.network]
                        }`}
                      >
                        {bundle.networkLabel}
                      </span>
                      <span className="text-xs font-medium text-slate-600 bg-[#F3F6FA] px-2.5 py-1 rounded-lg whitespace-nowrap">
                        {bundle.validity}
                      </span>
                    </div>

                    <div>
                      <p className="text-2xl font-extrabold text-[#071B3A] tabular-nums slashed-zero">
                        {bundle.volumeLabel}
                      </p>
                      <p className="text-sm font-medium text-slate-600 mt-0.5">{bundle.title}</p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-slate-500">
                        {tier === 'agent' ? 'Agent Rate' : 'Retail Rate'}
                      </p>
                      <p className="text-lg font-extrabold text-[#071B3A] tabular-nums slashed-zero">
                        {formatGHS(activePrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openOrderModal(bundle)}
                      className="px-4 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-semibold whitespace-nowrap transition-colors"
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedBundle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/75 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="buy-modal-title"
        >
          <div className="w-full max-w-md max-h-[90svh] flex flex-col rounded-2xl bg-white text-[#071B3A] shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#071B3A] text-white">
              <div className="min-w-0">
                <h2 id="buy-modal-title" className="font-bold text-base truncate">
                  {selectedBundle.title}
                </h2>
                <p className="text-xs font-medium text-[#00D9FF] tabular-nums slashed-zero uppercase">
                  {tier} Tier &bull; {formatGHS(checkoutFeeBreakdown.unitPrice)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBundle(null)}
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
                      setSelectedBundle(null);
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
              <form onSubmit={handleSubmitOrder} className="p-5 overflow-y-auto space-y-4">
                <div>
                  <label className="block text-sm font-semibold mb-1.5">
                    Recipient Phone Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter phone number (e.g., 0241234567)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero"
                    required
                  />
                  {phone.length >= 3 && (
                    <p className="text-xs font-medium text-slate-500 mt-1">
                      Detected line:{' '}
                      <strong className="text-[#071B3A]">
                        {detectedNetwork === 'YELLO'
                          ? 'MTN'
                          : detectedNetwork || 'Unknown prefix'}
                      </strong>
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="text-sm font-semibold">Select payment method</p>

                  <button
                    type="button"
                    onClick={() => setMethod('wallet')}
                    className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
                      method === 'wallet'
                        ? 'border-[#1677FF] bg-[#1677FF]/5'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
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
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Smartphone className="w-5 h-5 text-[#1677FF] shrink-0" />
                      <div>
                        <p className="text-sm font-bold">Paystack / MTN MoMo</p>
                        <p className="text-xs font-medium text-slate-500 tabular-nums slashed-zero">
                          Customer pays gateway fee ({formatGHS(checkoutFeeBreakdown.gatewayFee)})
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-white bg-[#1677FF] px-2 py-0.5 rounded-md whitespace-nowrap">
                      Instant
                    </span>
                  </button>
                </div>

                {method === 'momo' && (
                  <div className="p-3 rounded-xl bg-[#F3F6FA] border border-slate-200 text-xs space-y-1 tabular-nums slashed-zero">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Product Price</span>
                      <span className="font-semibold">{formatGHS(checkoutFeeBreakdown.unitPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-600">Payment Gateway Fee</span>
                      <span className="font-semibold">{formatGHS(checkoutFeeBreakdown.gatewayFee)}</span>
                    </div>
                    <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-[#071B3A]">
                      <span>Total Payable</span>
                      <span>{formatGHS(checkoutFeeBreakdown.totalPaid)}</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 transition-colors"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Processing Your Order...
                    </>
                  ) : method === 'wallet' ? (
                    `Pay ${formatGHS(checkoutFeeBreakdown.unitPrice)} from Wallet`
                  ) : (
                    `Pay ${formatGHS(checkoutFeeBreakdown.totalPaid)} with Paystack / MoMo`
                  )}
                </button>
              </form>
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