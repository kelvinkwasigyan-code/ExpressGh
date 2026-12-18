'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { X } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export function ChannelJoinBanner() {
  const [bubbleOpen, setBubbleOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const dismissed = window.localStorage.getItem('xdg_channel_dismissed');
        if (!dismissed) setBubbleOpen(true);
      } catch {
        setBubbleOpen(true);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  function dismissBubble() {
    setBubbleOpen(false);
    try {
      window.localStorage.setItem('xdg_channel_dismissed', '1');
    } catch {
      // ignore storage errors
    }
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-end gap-2.5">
      {/* Compact Conversation Speech Bubble */}
      {bubbleOpen && (
        <div
          role="region"
          aria-label="WhatsApp Channel Invitation"
          className="relative max-w-[230px] rounded-2xl bg-white/95 backdrop-blur-xl border border-slate-200/90 shadow-[0_12px_32px_rgba(7,27,58,0.16)] px-3.5 py-2.5 pr-7 animate-tab-enter"
        >
          <button
            type="button"
            onClick={dismissBubble}
            aria-label="Dismiss"
            className="absolute top-2 right-2 p-0.5 rounded-full text-slate-400 hover:text-[#071B3A] hover:bg-slate-100 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>

          <a
            href={BRAND_INFO.whatsappChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={dismissBubble}
            className="block space-y-0.5 group"
          >
            <p className="text-xs font-extrabold text-[#071B3A] group-hover:text-[#16A34A] transition-colors">
              Join our channel
            </p>
            <p className="text-[11px] font-medium text-slate-600 leading-snug">
              Tap for updates &amp; promo drops
            </p>
          </a>

          {/* Speech Bubble Pointer Tail */}
          <span
            aria-hidden="true"
            className="absolute -right-1.5 bottom-3.5 w-3 h-3 rotate-45 bg-white border-r border-t border-slate-200/90"
          />
        </div>
      )}

      {/* Compact Floating WhatsApp Icon Button */}
      <button
        type="button"
        onClick={() => {
          if (bubbleOpen) {
            window.open(BRAND_INFO.whatsappChannelUrl, '_blank', 'noopener,noreferrer');
            dismissBubble();
          } else {
            setBubbleOpen(true);
          }
        }}
        aria-label="Join EXPRESS DATAGH WhatsApp Channel"
        title="Join EXPRESS DATAGH WhatsApp Channel"
        className="w-12 h-12 rounded-full bg-white shadow-[0_10px_28px_rgba(22,163,74,0.32)] ring-1 ring-black/5 flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shrink-0"
      >
        <Image
          src="/whatsapp.png"
          alt="WhatsApp Channel"
          width={38}
          height={38}
          className="w-9 h-9 object-contain"
        />
      </button>
    </div>
  );
}