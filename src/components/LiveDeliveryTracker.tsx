'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, Clock, RefreshCw, Radio } from 'lucide-react';

export type TrackerNetwork = 'YELLO' | 'TELECEL' | 'AIRTELTIGO' | 'DIGITAL';

interface DeliveryStatusPayload {
  network: TrackerNetwork;
  portalName: string;
  status: 'fast' | 'moderate' | 'delayed';
  mode: 'live' | 'standby';
  webhookActive: boolean;
  apiOnline: boolean | null;
  latencyMs: number | null;
  headline: string;
  detail: string;
  avgDeliveryText: string;
  processingCount: number;
  deliveredCount: number;
  checkedAt: string;
}

const STATUS_STYLES: Record<
  DeliveryStatusPayload['status'],
  { dot: string; badge: string; label: string }
> = {
  fast: {
    dot: 'bg-[#16A34A]',
    badge: 'bg-[#16A34A]/10 text-[#15803D] border-[#16A34A]/25',
    label: 'Fast Delivery',
  },
  moderate: {
    dot: 'bg-[#D97706]',
    badge: 'bg-[#D97706]/10 text-[#B45309] border-[#D97706]/25',
    label: 'Busy Queue',
  },
  delayed: {
    dot: 'bg-[#DC2626]',
    badge: 'bg-[#DC2626]/10 text-[#B91C1C] border-[#DC2626]/25',
    label: 'Delayed',
  },
};

export function LiveDeliveryTracker({ networkKey }: { networkKey: TrackerNetwork }) {
  const [data, setData] = useState<DeliveryStatusPayload | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSnapshot = useCallback(async () => {
    const res = await fetch(`/api/delivery-status?network=${networkKey}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as DeliveryStatusPayload;
  }, [networkKey]);

  const handleManualRefresh = async () => {
    setRefreshing(true);
    try {
      const json = await loadSnapshot();
      if (json) setData(json);
    } catch {
      // Keep last known snapshot on transient network errors
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;

    const run = async () => {
      try {
        const json = await loadSnapshot();
        if (active && json) setData(json);
      } catch {
        // Keep last known snapshot on transient network errors
      }
    };

    void run();
    const timer = window.setInterval(() => {
      void run();
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [loadSnapshot]);

  const tone = STATUS_STYLES[data?.status || 'fast'];

  return (
    <div className="max-w-3xl mx-auto rounded-[22px] bg-white/85 backdrop-blur-xl border border-slate-200/80 shadow-[0_8px_26px_rgba(7,27,58,0.05)] p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${tone.dot}`} />
          <span className="text-xs font-extrabold uppercase tracking-wider text-[#071B3A] whitespace-nowrap">
            Live Delivery Tracker
          </span>
          <span className="text-xs font-medium text-slate-500 truncate">
            &bull; {data?.portalName || 'Checking portal...'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${tone.badge}`}
          >
            {tone.label}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${
              data?.mode === 'live'
                ? 'bg-[#071B3A] text-[#00D9FF]'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            <Radio className="w-3 h-3 shrink-0" />
            {data?.mode === 'live'
              ? data.webhookActive
                ? 'Live API + Webhook'
                : 'Live API Sync'
              : 'Standby Feed'}
          </span>
          <button
            type="button"
            onClick={() => void handleManualRefresh()}
            disabled={refreshing}
            aria-label="Refresh live delivery status"
            className="w-7 h-7 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-bold text-[#071B3A]">
            {data?.headline || 'Checking live portal delivery speed...'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            {data?.detail || 'Syncing queue and fulfillment status.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F3F6FA] border border-slate-200/80 text-[#071B3A] font-semibold whitespace-nowrap slashed-zero">
            <Clock className="w-3.5 h-3.5 text-[#1677FF] shrink-0" />
            <span>{data?.avgDeliveryText || '1–4 mins'}</span>
          </div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F3F6FA] border border-slate-200/80 text-[#071B3A] font-semibold whitespace-nowrap slashed-zero">
            <Activity className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
            <span>{data ? `${data.processingCount} queued` : '0 queued'}</span>
          </div>
          {data?.checkedAt && (
            <span className="text-[11px] font-medium text-slate-500 whitespace-nowrap slashed-zero">
              {data.checkedAt}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}