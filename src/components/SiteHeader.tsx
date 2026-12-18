'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap, Menu, X, Search, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { BRAND_INFO } from '@/lib/store';
import { TrackOrderModal } from '@/components/TrackOrderModal';

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);

  const links = [
    { href: '/', label: 'Home' },
    { href: '/buy', label: 'Store' },
    { href: '/mtnup2u', label: 'MTN Up2U' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#071B3A] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/buy" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF] flex items-center justify-center shadow-sm shadow-[#1677FF]/30">
              <Zap className="w-5 h-5 text-[#00D9FF] fill-current" />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-base sm:text-lg tracking-tight">
                Express <span className="text-[#00D9FF]">DataGh</span>
              </span>
              <span className="block text-[11px] font-medium text-slate-300">
                {BRAND_INFO.domain}
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {links.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-white/12 text-[#00D9FF]'
                      : 'text-slate-200 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-sm font-semibold text-white whitespace-nowrap transition-colors"
            >
              <Search className="w-4 h-4 text-[#00D9FF]" />
              Track Order
            </button>
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-semibold whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              24/7 Support
            </a>
          </div>

          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-label="Toggle Menu"
            className="md:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-white/10 bg-[#071B3A] px-4 py-3 space-y-1.5">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  pathname === item.href
                    ? 'bg-[#1677FF] text-white'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setTrackOpen(true);
              }}
              className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-slate-200 hover:bg-white/10"
            >
              <Search className="w-4 h-4 text-[#00D9FF]" />
              Track Order
            </button>
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold"
            >
              <MessageCircle className="w-4 h-4" />
              WhatsApp {BRAND_INFO.whatsappDisplay}
            </a>
          </div>
        )}
      </header>

      <TrackOrderModal open={trackOpen} onClose={() => setTrackOpen(false)} />
    </>
  );
}