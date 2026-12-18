'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, Search, MessageCircle } from 'lucide-react';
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
      <header className="sticky top-0 z-40 bg-white text-[#071B3A] border-b border-slate-200 shadow-xs">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/buy" className="flex items-center shrink-0">
            <Image
              src="/logo.png"
              alt="XpressDataGH - Buy Sell Exchange"
              width={180}
              height={49}
              className="h-9 sm:h-11 w-auto object-contain"
              priority
            />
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
                      ? 'bg-[#071B3A] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-[#071B3A]'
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
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-[#F3F6FA] hover:bg-slate-200/70 text-sm font-semibold text-[#071B3A] whitespace-nowrap transition-colors"
            >
              <Search className="w-4 h-4 text-[#1677FF]" />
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
            className="md:hidden p-2 rounded-lg text-[#071B3A] hover:bg-slate-100"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {open && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                  pathname === item.href
                    ? 'bg-[#071B3A] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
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
              className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-[#071B3A] hover:bg-slate-100"
            >
              <Search className="w-4 h-4 text-[#1677FF]" />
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