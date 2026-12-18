'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Zap, Menu, X, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { BRAND_INFO } from '@/lib/store';

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const links = [
    { href: '/', label: 'Home' },
    { href: '/buy', label: 'Buy Data & Services' },
    { href: '/mtnup2u', label: 'MTN Up2U' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#071B3A] text-white border-b border-[#145DA0]/40">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/buy" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#1677FF] text-white flex items-center justify-center font-black shadow-sm shadow-[#1677FF]/40 ring-1 ring-[#00D9FF]/50">
            <Zap className="w-5 h-5 text-[#00D9FF] fill-current" />
          </div>
          <div className="leading-tight">
            <span className="font-extrabold text-lg tracking-tight">
              Express <span className="text-[#00D9FF]">DataGh</span>
            </span>
            <span className="block text-[11px] font-medium text-slate-300">
              {BRAND_INFO.domain} &bull; 24/7
            </span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-2">
          {links.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3.5 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#1677FF] text-white shadow-xs'
                    : 'text-slate-200 hover:bg-[#145DA0]/40 hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <a
            href={BRAND_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-green-700 text-white text-sm font-semibold whitespace-nowrap transition-colors"
          >
            <MessageCircle className="w-4 h-4" />
            Support
          </a>
        </nav>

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
        <div className="md:hidden border-t border-[#145DA0]/40 bg-[#071B3A] px-4 py-3 space-y-1.5">
          {links.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={`block px-3 py-2 rounded-lg text-sm font-semibold ${
                pathname === item.href
                  ? 'bg-[#1677FF] text-white'
                  : 'text-slate-200 hover:bg-[#145DA0]/40'
              }`}
            >
              {item.label}
            </Link>
          ))}
          <a
            href={BRAND_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#16A34A] text-white text-sm font-semibold"
          >
            <MessageCircle className="w-4 h-4" />
            WhatsApp Support ({BRAND_INFO.whatsappDisplay})
          </a>
        </div>
      )}
    </header>
  );
}