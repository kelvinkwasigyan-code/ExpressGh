'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  LayoutGrid,
  ChevronDown,
  Wifi,
} from 'lucide-react';
import {
  BUNDLES,
  formatGHS,
  getWalletBalance,
  type DataBundle,
  type NetworkId,
  type ProductCategory,
} from '@/lib/store';
import { TrackOrderModal } from '@/components/TrackOrderModal';
import { OrderDropUpSheet } from '@/components/OrderDropUpSheet';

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
    label: string;
    subtext: string;
    price: string;
    divider: string;
  }
> = {
  YELLO: {
    card: 'bg-[#FFCC00] text-[#071B3A] border-[#E6B800] hover:bg-[#F5C400]',
    label: 'text-[#071B3A]/80',
    subtext: 'text-[#071B3A]/75',
    price: 'text-[#071B3A]',
    divider: 'border-[#071B3A]/15',
  },
  TELECEL: {
    card: 'bg-[#D91E2A] text-white border-[#B81620] hover:bg-[#C81924]',
    label: 'text-white/85',
    subtext: 'text-white/80',
    price: 'text-white',
    divider: 'border-white/20',
  },
  AIRTELTIGO: {
    card: 'bg-[#145DA0] text-white border-[#0F4980] hover:bg-[#11508B]',
    label: 'text-[#00D9FF]',
    subtext: 'text-white/80',
    price: 'text-white',
    divider: 'border-white/20',
  },
  OTHER: {
    card: 'bg-[#071B3A] text-white border-[#145DA0]/60 hover:bg-[#0B254D]',
    label: 'text-[#00D9FF]',
    subtext: 'text-slate-300',
    price: 'text-[#00D9FF]',
    divider: 'border-white/15',
  },
};

export function BuyPageClient() {
  const [tier, setTier] = useState<'retail' | 'agent'>('retail');
  const [activeTab, setActiveTab] = useState<StoreTab>('DATA');
  const [selectedNetwork, setSelectedNetwork] = useState<DataNetwork>('YELLO');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [digitalFilter, setDigitalFilter] = useState<'ALL_DIGITAL' | ProductCategory>('ALL_DIGITAL');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const [sheetBundle, setSheetBundle] = useState<DataBundle | null>(null);
  const [walletBalance, setWalletBalance] = useState(() => getWalletBalance());
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tier') === 'agent') {
      queueMicrotask(() => setTier('agent'));
    }
  }, []);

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

  function getPrice(b: DataBundle): number {
    return tier === 'agent'
      ? Math.min(b.agentPrice, b.promoPrice ?? b.agentPrice)
      : (b.promoPrice ?? b.retailPrice);
  }

  function handleSelectNetwork(next: DataNetwork) {
    setActiveTab('DATA');
    setSelectedNetwork(next);
    setDropdownOpen(false);
  }

  function handleSelectDigital() {
    setActiveTab('DIGITAL');
    setDropdownOpen(false);
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
              Buy Data &amp; Digital Services
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Tap any package below to enter your recipient number and checkout.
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
            <Link
              href="/agent"
              className="px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 text-[#1677FF] hover:bg-white hover:shadow-xs"
            >
              Become Agent
            </Link>
          </div>
        </div>

        {/* Floating Tab Bar (Data Bundles Dropdown + Services) */}
        <div ref={dropdownRef} className="sticky top-20 z-30 max-w-xl">
          <div className="rounded-[22px] bg-white/80 backdrop-blur-xl border border-white/80 shadow-[0_12px_32px_rgba(7,27,58,0.10)] ring-1 ring-slate-200/80 p-1.5">
            <div className="relative grid grid-cols-2">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-2xl bg-[#071B3A] shadow-md shadow-[#071B3A]/20 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  transform: `translateX(${activeTab === 'DATA' ? '0%' : '100%'})`,
                }}
              />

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
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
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

        {/* Full-Width Bundle Grid */}
        <div
          key={`${activeTab}-${selectedNetwork}`}
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 animate-tab-enter"
        >
          {visibleBundles.map((bundle) => {
            const price = getPrice(bundle);
            const theme = NETWORK_CARD_THEME[bundle.network];
            return (
              <button
                key={bundle.id}
                type="button"
                onClick={() => setSheetBundle(bundle)}
                className={`relative p-4 rounded-[20px] border text-left transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-3 ${theme.card}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-extrabold uppercase tracking-wide ${theme.label}`}>
                    {bundle.networkLabel}
                  </span>
                  <span className={`text-[11px] font-medium ${theme.subtext}`}>
                    {bundle.validity}
                  </span>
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
                    <span className="text-[11px] font-medium line-through tabular-nums slashed-zero opacity-70">
                      {formatGHS(bundle.retailPrice)}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Drop-Up Checkout Sheet */}
      {sheetBundle && (
        <OrderDropUpSheet
          key={`${sheetBundle.id}-${tier}`}
          bundle={sheetBundle}
          tier={tier}
          walletBalance={walletBalance}
          onClose={() => setSheetBundle(null)}
          onWalletUpdate={(bal) => setWalletBalance(bal)}
          onTrackOrder={(ref) => {
            setTrackRef(ref);
            setTrackOpen(true);
          }}
        />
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