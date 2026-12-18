'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Download,
  Search,
  Check,
  ShieldCheck,
  LayoutGrid,
  ChevronDown,
  Wifi,
} from 'lucide-react';
import {
  BUNDLES,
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

type DataNetwork = 'YELLO' | 'TELECEL' | 'AIRTELTIGO';
type StoreTab = 'DATA' | 'DIGITAL';

const DATA_NETWORKS: {
  key: DataNetwork;
  label: string;
  dot: string;
}[] = [
  { key: 'YELLO', label: 'MTN', dot: 'bg-[#FFCC00]' },
  { key: 'TELECEL', label: 'Telecel', dot: 'bg-[#D91E2A]' },
  { key: 'AIRTELTIGO', label: 'AirtelTigo', dot: 'bg-[#1677FF]' },
];

const DIGITAL_CATEGORIES: { key: 'ALL_DIGITAL' | ProductCategory; label: string }[] = [
  { key: 'ALL_DIGITAL', label: 'All' },
  { key: 'mashup', label: 'Mashup' },
  { key: 'airtime', label: 'Airtime' },
  { key: 'bulk_sms', label: 'Bulk SMS' },
  { key: 'result_checker', label: 'WAEC / BECE' },
  { key: 'tv_subscription', label: 'TV' },
  { key: 'gift_card', label: 'Gift Cards' },
];

const NETWORK_CARD_THEME: Record<
  NetworkId,
  {
    card: string;
    selectedRing: string;
    label: string;
    subtext: string;
    price: string;
    divider: string;
    checkBg: string;
  }
> = {
  YELLO: {
    card: 'bg-[#FFCC00] text-[#071B3A] border-[#E6B800] hover:bg-[#F5C400]',
    selectedRing: 'ring-2 ring-[#071B3A] ring-offset-2 ring-offset-[#F3F6FA] shadow-lg shadow-amber-500/25',
    label: 'text-[#071B3A]/80',
    subtext: 'text-[#071B3A]/75',
    price: 'text-[#071B3A]',
    divider: 'border-[#071B3A]/15',
    checkBg: 'bg-[#071B3A] text-[#FFCC00]',
  },
  TELECEL: {
    card: 'bg-[#D91E2A] text-white border-[#B81620] hover:bg-[#C81924]',
    selectedRing: 'ring-2 ring-[#071B3A] ring-offset-2 ring-offset-[#F3F6FA] shadow-lg shadow-red-600/25',
    label: 'text-white/85',
    subtext: 'text-white/80',
    price: 'text-white',
    divider: 'border-white/20',
    checkBg: 'bg-white text-[#D91E2A]',
  },
  AIRTELTIGO: {
    card: 'bg-[#145DA0] text-white border-[#0F4980] hover:bg-[#11508B]',
    selectedRing: 'ring-2 ring-[#071B3A] ring-offset-2 ring-offset-[#F3F6FA] shadow-lg shadow-[#145DA0]/30',
    label: 'text-[#00D9FF]',
    subtext: 'text-white/80',
    price: 'text-white',
    divider: 'border-white/20',
    checkBg: 'bg-[#00D9FF] text-[#071B3A]',
  },
  OTHER: {
    card: 'bg-[#071B3A] text-white border-[#145DA0]/60 hover:bg-[#0B254D]',
    selectedRing: 'ring-2 ring-[#1677FF] ring-offset-2 ring-offset-[#F3F6FA] shadow-lg shadow-[#071B3A]/25',
    label: 'text-[#00D9FF]',
    subtext: 'text-slate-300',
    price: 'text-[#00D9FF]',
    divider: 'border-white/15',
    checkBg: 'bg-[#1677FF] text-white',
  },
};

export function BuyPageClient() {
  const [tier, setTier] = useState<'retail' | 'agent'>('retail');
  const [activeTab, setActiveTab] = useState<StoreTab>('DATA');
  const [selectedNetwork, setSelectedNetwork] = useState<DataNetwork>('YELLO');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [digitalFilter, setDigitalFilter] = useState<'ALL_DIGITAL' | ProductCategory>('ALL_DIGITAL');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const visibleBundles = useMemo(() => {
    if (activeTab === 'DIGITAL') {
      return BUNDLES.filter((b) => {
        const isDigital = b.category !== 'non_expiry_data' && b.category !== '90_day_data';
        if (!isDigital) return false;
        if (digitalFilter === 'ALL_DIGITAL') return true;
        return b.category === digitalFilter;
      });
    }
    return BUNDLES.filter(
      (b) =>
        b.network === selectedNetwork &&
        (b.category === 'non_expiry_data' || b.category === '90_day_data')
    );
  }, [activeTab, selectedNetwork, digitalFilter]);

  const [selectedId, setSelectedId] = useState<string>(BUNDLES[0].id);
  const selectedBundle: DataBundle = useMemo(
    () => BUNDLES.find((b) => b.id === selectedId) || visibleBundles[0] || BUNDLES[0],
    [selectedId, visibleBundles]
  );

  const [phone, setPhone] = useState('');
  const [method, setMethod] = useState<'wallet' | 'momo'>('momo');
  const [walletBalance, setWalletBalance] = useState(() => getWalletBalance());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<DataOrder | null>(null);

  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  function getPrice(b: DataBundle): number {
    return tier === 'agent'
      ? Math.min(b.agentPrice, b.promoPrice ?? b.agentPrice)
      : (b.promoPrice ?? b.retailPrice);
  }

  const unitPrice = getPrice(selectedBundle);
  const feeBreakdown = useMemo(() => calculateCustomerFeeCheckout(unitPrice), [unitPrice]);
  const detectedNetwork = useMemo(() => detectNetworkFromPhone(phone), [phone]);

  function handleSelectNetwork(next: DataNetwork) {
    setActiveTab('DATA');
    setSelectedNetwork(next);
    setDropdownOpen(false);
    setCreatedOrder(null);
    setError(null);
    const firstMatch = BUNDLES.find(
      (b) => b.network === next && (b.category === 'non_expiry_data' || b.category === '90_day_data')
    );
    if (firstMatch) setSelectedId(firstMatch.id);
  }

  function handleSelectDigital() {
    setActiveTab('DIGITAL');
    setDropdownOpen(false);
    setCreatedOrder(null);
    setError(null);
    const firstMatch = BUNDLES.find(
      (b) => b.category !== 'non_expiry_data' && b.category !== '90_day_data'
    );
    if (firstMatch) setSelectedId(firstMatch.id);
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedOrder(null);

    const normalized = normalizeGhanaPhone(phone);
    if (!isValidGhanaPhone(normalized)) {
      setError('Enter a valid 10-digit Ghana mobile number (e.g. 0241234567).');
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
        setError(data.error || 'Could not complete order. Please try again.');
        return;
      }
      setCreatedOrder(data.order || null);
    } catch {
      setError('Network error while submitting order. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const networkBadge = (net: NetworkId) => {
    if (net === 'YELLO') return 'MTN';
    if (net === 'TELECEL') return 'Telecel';
    if (net === 'AIRTELTIGO') return 'AirtelTigo';
    return 'Digital';
  };

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Clean Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
              Buy Data &amp; Digital Services
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Select a package, enter your recipient number, and pay securely.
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
          {/* Left Column: Floating Tab Bar (Data Bundles Dropdown + Services) */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">
            <div ref={dropdownRef} className="sticky top-20 z-30">
              <div className="rounded-[22px] bg-white/80 backdrop-blur-xl border border-white/80 shadow-[0_12px_32px_rgba(7,27,58,0.10)] ring-1 ring-slate-200/80 p-1.5">
                <div className="relative grid grid-cols-2">
                  {/* Sliding Active Indicator */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-2xl bg-[#071B3A] shadow-md shadow-[#071B3A]/20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: `translateX(${activeTab === 'DATA' ? '0%' : '100%'})`,
                    }}
                  />

                  {/* Tab 1: Data Bundles Dropdown Trigger */}
                  <button
                    type="button"
                    aria-expanded={dropdownOpen}
                    onClick={() => {
                      if (activeTab !== 'DATA') {
                        handleSelectNetwork(selectedNetwork);
                        setDropdownOpen(true);
                      } else {
                        setDropdownOpen((prev) => !prev);
                      }
                    }}
                    className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold transition-colors duration-200 whitespace-nowrap ${
                      activeTab === 'DATA'
                        ? 'text-white'
                        : 'text-[#071B3A]/75 hover:text-[#071B3A]'
                    }`}
                  >
                    <Wifi
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'DATA' ? 'text-[#00D9FF]' : 'text-[#145DA0]'
                      }`}
                    />
                    <span>Data Bundles</span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${
                        activeTab === 'DATA'
                          ? 'bg-white/15 text-white'
                          : 'bg-slate-200/80 text-[#071B3A]'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          DATA_NETWORKS.find((n) => n.key === selectedNetwork)?.dot || 'bg-[#FFCC00]'
                        }`}
                      />
                      {DATA_NETWORKS.find((n) => n.key === selectedNetwork)?.label}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        dropdownOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Tab 2: Services */}
                  <button
                    type="button"
                    onClick={handleSelectDigital}
                    className={`relative z-10 flex items-center justify-center gap-2 py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold transition-colors duration-200 whitespace-nowrap ${
                      activeTab === 'DIGITAL'
                        ? 'text-white'
                        : 'text-[#071B3A]/75 hover:text-[#071B3A]'
                    }`}
                  >
                    <LayoutGrid
                      className={`w-4 h-4 shrink-0 ${
                        activeTab === 'DIGITAL' ? 'text-[#00D9FF]' : 'text-[#145DA0]'
                      }`}
                    />
                    <span>Services</span>
                  </button>
                </div>
              </div>

              {/* Frosted Network Dropdown Menu */}
              {dropdownOpen && (
                <div className="mt-2 w-full sm:w-64 rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_16px_40px_rgba(7,27,58,0.14)] p-1.5 animate-tab-enter">
                  <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Select Network
                  </p>
                  {DATA_NETWORKS.map((net) => {
                    const isCurrent = activeTab === 'DATA' && selectedNetwork === net.key;
                    return (
                      <button
                        key={net.key}
                        type="button"
                        onClick={() => handleSelectNetwork(net.key)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-colors whitespace-nowrap ${
                          isCurrent
                            ? 'bg-[#071B3A] text-white'
                            : 'text-[#071B3A] hover:bg-slate-100'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-full ${net.dot}`} />
                          {net.label}
                        </span>
                        {isCurrent && <Check className="w-4 h-4 text-[#00D9FF]" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {activeTab === 'DIGITAL' && (
              <div className="flex flex-wrap gap-1.5 animate-tab-enter">
                {DIGITAL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setDigitalFilter(cat.key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition-colors ${
                      digitalFilter === cat.key
                        ? 'bg-[#1677FF] text-white border-[#1677FF]'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            )}

            {/* Bundle Selection Grid */}
            <div
              key={`${activeTab}-${selectedNetwork}`}
              className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-tab-enter"
            >
              {visibleBundles.map((bundle) => {
                const isSelected = selectedBundle.id === bundle.id;
                const price = getPrice(bundle);
                const theme = NETWORK_CARD_THEME[bundle.network];
                return (
                  <button
                    key={bundle.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(bundle.id);
                      setCreatedOrder(null);
                      setError(null);
                    }}
                    className={`relative p-4 rounded-[20px] border text-left transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-3 ${theme.card} ${
                      isSelected ? theme.selectedRing : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[11px] font-extrabold uppercase tracking-wide ${theme.label}`}>
                        {bundle.networkLabel}
                      </span>
                      {isSelected ? (
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center ${theme.checkBg}`}>
                          <Check className="w-3 h-3" />
                        </span>
                      ) : (
                        <span className={`text-[11px] font-medium ${theme.subtext}`}>
                          {bundle.validity}
                        </span>
                      )}
                    </div>

                    <div>
                      <p className="text-xl sm:text-2xl font-extrabold tabular-nums slashed-zero">
                        {bundle.volumeLabel}
                      </p>
                      {bundle.category !== 'non_expiry_data' && bundle.category !== '90_day_data' && (
                        <p className={`text-xs font-medium truncate mt-0.5 ${theme.subtext}`}>
                          {bundle.title}
                        </p>
                      )}
                    </div>

                    <div className={`pt-2 border-t flex items-baseline justify-between gap-2 ${theme.divider}`}>
                      <span className={`text-sm sm:text-base font-extrabold tabular-nums slashed-zero ${theme.price}`}>
                        {formatGHS(price)}
                      </span>
                      {bundle.promoPrice !== null && tier === 'retail' && (
                        <span className={`text-[11px] font-medium line-through tabular-nums slashed-zero opacity-70`}>
                          {formatGHS(bundle.retailPrice)}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Integrated Checkout Panel */}
          <div className="lg:col-span-5 xl:col-span-4 rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 shadow-[0_12px_40px_rgba(7,27,58,0.08)] lg:sticky lg:top-20 overflow-hidden">
            <div className="px-5 py-4 bg-[#071B3A] text-white flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00D9FF]">
                  Order Summary
                </p>
                <h2 className="font-bold text-base truncate">{selectedBundle.title}</h2>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-white/10 text-white text-xs font-extrabold tabular-nums slashed-zero whitespace-nowrap">
                {formatGHS(unitPrice)}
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
                  <h3 className="text-lg font-extrabold text-[#071B3A] mt-0.5">
                    Order Submitted
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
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

                <div className="flex flex-col gap-2 pt-1">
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
                      }}
                      className="py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-[#071B3A] hover:bg-slate-50 whitespace-nowrap"
                    >
                      New Order
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCheckout} className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                    Recipient Phone Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="024 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero bg-[#F3F6FA]/50"
                    required
                  />
                  <div className="flex items-center justify-between mt-1.5 text-xs text-slate-500">
                    <span>
                      Line:{' '}
                      <strong className="text-[#071B3A]">
                        {phone.length >= 3
                          ? detectedNetwork
                            ? networkBadge(detectedNetwork)
                            : 'Other prefix'
                          : 'Waiting for number'}
                      </strong>
                    </span>
                    <span className="uppercase font-semibold text-[#145DA0]">{tier} tier</span>
                  </div>
                </div>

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