'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import {
  BUNDLES,
  formatGHS,
  getWalletBalance,
  type DataBundle,
} from '@/lib/store';
import { TrackOrderModal } from '@/components/TrackOrderModal';
import { OrderDropUpSheet } from '@/components/OrderDropUpSheet';

interface DeliveryStatus {
  network: string;
  status: 'fast' | 'steady' | 'delayed';
  headline: string;
  detail: string;
  checkedAt: string;
}

export function MtnUp2uClient() {
  const mtnBundles = useMemo(
    () =>
      BUNDLES.filter(
        (b) =>
          b.network === 'YELLO' &&
          (b.category === 'non_expiry_data' || b.category === '90_day_data')
      ),
    []
  );
  const [tier, setTier] = useState<'retail' | 'agent'>('retail');
  const [sheetBundle, setSheetBundle] = useState<DataBundle | null>(null);
  const [walletBalance, setWalletBalance] = useState(() => getWalletBalance());
  const [delivery, setDelivery] = useState<DeliveryStatus | null>(null);
  const [loadingDelivery, setLoadingDelivery] = useState(false);

  const [trackOpen, setTrackOpen] = useState(false);
  const [trackRef, setTrackRef] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('tier') === 'agent') {
      queueMicrotask(() => setTier('agent'));
    }
  }, []);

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

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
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
              Tap any MTN bundle to verify your line and checkout instantly.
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

        {/* Full-Width MTN Bundle Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5">
          {mtnBundles.map((bundle) => {
            const price = getPrice(bundle);
            return (
              <button
                key={bundle.id}
                type="button"
                onClick={() => setSheetBundle(bundle)}
                className="p-4 rounded-[20px] border text-left transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.98] flex flex-col justify-between gap-3 bg-[#FFCC00] text-[#071B3A] border-[#E6B800] hover:bg-[#F5C400]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#071B3A]/80">
                    MTN
                  </span>
                  <span className="text-[11px] font-medium text-[#071B3A]/75">
                    {bundle.validity}
                  </span>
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
      </div>

      {/* Drop-Up Checkout Sheet with Inline MTN Line Verify */}
      {sheetBundle && (
        <OrderDropUpSheet
          key={`${sheetBundle.id}-${tier}`}
          bundle={sheetBundle}
          tier={tier}
          walletBalance={walletBalance}
          showLineVerify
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