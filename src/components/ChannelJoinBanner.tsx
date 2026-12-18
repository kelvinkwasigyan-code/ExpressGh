'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { X, ArrowUpRight } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export function ChannelJoinBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const dismissed = window.localStorage.getItem('xdg_channel_dismissed');
        if (!dismissed) setVisible(true);
      } catch {
        setVisible(true);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  function handleDismiss() {
    setVisible(false);
    try {
      window.localStorage.setItem('xdg_channel_dismissed', '1');
    } catch {
      // ignore storage errors
    }
  }

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-[24px] bg-white/95 backdrop-blur-2xl border border-slate-200/80 ring-1 ring-black/5 shadow-[0_20px_50px_rgba(7,27,58,0.18)] p-4 animate-sheet-up"
      role="region"
      aria-label="WhatsApp Channel Invitation"
    >
      <div className="flex items-start gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[#16A34A]/10 flex items-center justify-center shrink-0">
          <Image
            src="/whatsapp.png"
            alt="WhatsApp Channel"
            width={28}
            height={28}
            className="w-7 h-7 object-contain"
          />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-extrabold text-[#071B3A] leading-snug">
              Join EXPRESS DATAGH &#x1F1EC;&#x1F1ED;
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss channel invitation"
              className="p-1 rounded-full text-slate-400 hover:text-[#071B3A] hover:bg-slate-100 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Follow our WhatsApp Channel for promo price drops, restocks, and instant network updates.
          </p>

          <div className="mt-3 flex items-center gap-2">
            <a
              href={BRAND_INFO.whatsappChannelUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDismiss}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold whitespace-nowrap shadow-sm shadow-[#16A34A]/25 transition-all active:scale-[0.98]"
            >
              Join Channel
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={handleDismiss}
              className="px-3 py-2 rounded-full text-xs font-semibold text-slate-500 hover:text-[#071B3A] hover:bg-slate-100 transition-colors whitespace-nowrap"
            >
              Later
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}