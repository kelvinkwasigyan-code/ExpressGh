'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, Clock, Radio } from 'lucide-react';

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
    dot: 'bg-[#22C55E] shadow-[0_0_8px_rgba(34,197,94,0.85)]',
    badge: 'bg-[#22C55E]/15 text-[#86EFAC] border-[#22C55E]/30',
    label: 'Fast',
  },
  moderate: {
    dot: 'bg-[#F59E0B] shadow-[0_0_8px_rgba(245,158,11,0.85)]',
    badge: 'bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/30',
    label: 'Busy',
  },
  delayed: {
    dot: 'bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.85)]',
    badge: 'bg-[#EF4444]/15 text-[#FCA5A5] border-[#EF4444]/30',
    label: 'Delayed',
  },
};

export function LiveDeliveryTracker({ networkKey }: { networkKey: TrackerNetwork }) {
  const [data, setData] = useState<DeliveryStatusPayload | null>(null);

  const loadSnapshot = useCallback(async () => {
    const res = await fetch(`/api/delivery-status?network=${networkKey}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as DeliveryStatusPayload;
  }, [networkKey]);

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
    }, 15000);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void run();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [loadSnapshot]);

  const tone = STATUS_STYLES[data?.status || 'fast'];

  return (
    <div className="max-w-2xl mx-auto rounded-2xl bg-[linear-gradient(135deg,#071B3A_0%,#0E3468_55%,#145DA0_100%)] border border-[#00D9FF]/30 shadow-[0_10px_28px_rgba(7,27,58,0.22)] px-4 py-2.5 text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className={`w-2 h-2 rounded-full shrink-0 ${tone.dot}`} />
          <div className="min-w-0 flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#00D9FF] whitespace-nowrap">
              Live Tracker
            </span>
            <span className="text-white/40">&bull;</span>
            <span className="text-xs font-semibold text-white truncate">
              {data?.portalName || 'Checking portal...'}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold whitespace-nowrap ${tone.badge}`}
            >
              {tone.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-[11px]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-white font-semibold whitespace-nowrap slashed-zero">
            <Clock className="w-3 h-3 text-[#00D9FF] shrink-0" />
            {data?.avgDeliveryText || '1–4 mins'}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-white font-semibold whitespace-nowrap slashed-zero">
            <Activity className="w-3 h-3 text-[#00D9FF] shrink-0" />
            {data ? `${data.processingCount} queued` : '0 queued'}
          </span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-semibold whitespace-nowrap ${
              data?.mode === 'live'
                ? 'bg-[#00D9FF]/15 border-[#00D9FF]/40 text-[#00D9FF]'
                : 'bg-white/10 border-white/15 text-slate-200'
            }`}
          >
            <Radio className="w-3 h-3 shrink-0" />
            {data?.mode === 'live'
              ? data.webhookActive
                ? 'Live + Webhook'
                : 'Live Sync'
              : 'Standby'}
          </span>
          {data?.checkedAt && (
            <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap slashed-zero pl-0.5">
              {data.checkedAt}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}