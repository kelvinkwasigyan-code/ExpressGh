'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Menu,
  X,
  Search,
  Home,
  ShoppingBag,
  ShieldCheck,
  Bell,
  ChevronRight,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { BRAND_INFO } from '@/lib/store';
import { TrackOrderModal } from '@/components/TrackOrderModal';
import { NotificationBell } from '@/components/NotificationBell';

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [alreadyJoined, setAlreadyJoined] = useState(false);
  const [isAgentSubdomain, setIsAgentSubdomain] = useState(false);
  const [noticeBanner, setNoticeBanner] = useState<{
    enabled?: boolean;
    message?: string;
    type?: 'info' | 'warning';
    linkLabel?: string;
    linkUrl?: string;
  } | null>(null);

  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    if (host.endsWith('.xpressdatagh.com')) {
      const sub = host.slice(0, -'.xpressdatagh.com'.length);
      if (sub && !['www', 'api', 'admin', 'mail', 'app'].includes(sub)) {
        setIsAgentSubdomain(true);
      }
    }
    fetch('/api/storefront-notice', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.banner) setNoticeBanner(d.banner);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setAlreadyJoined(window.localStorage.getItem('xdg_channel_joined') === '1');
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function toggleAlreadyJoined() {
    const next = !alreadyJoined;
    setAlreadyJoined(next);
    try {
      window.localStorage.setItem('xdg_channel_joined', next ? '1' : '0');
      window.dispatchEvent(new CustomEvent('xdg:channel-joined-changed'));
    } catch {
      // ignore
    }
  }

  const links = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/store', label: 'Store', icon: ShoppingBag },
    { href: '/agent', label: 'Agent Portal', icon: ShieldCheck },
  ];

  if (
    pathname?.toLowerCase().startsWith('/dagodzoisxpressdataghadmin') ||
    pathname?.startsWith('/s/') ||
    isAgentSubdomain
  ) {
    return null;
  }

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-xl text-[#071B3A] border-b border-slate-200/70">
        {noticeBanner?.enabled && noticeBanner.message && (
          <div
            className={`px-4 py-1.5 text-center text-xs font-bold ${
              noticeBanner.type === 'warning'
                ? 'bg-amber-400 text-[#071B3A]'
                : 'bg-[#1677FF] text-white'
            }`}
          >
            <span>{noticeBanner.message}</span>
            {noticeBanner.linkLabel && noticeBanner.linkUrl && (
              <a
                href={noticeBanner.linkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-2 underline font-extrabold"
              >
                {noticeBanner.linkLabel}
              </a>
            )}
          </div>
        )}
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="relative flex items-center shrink-0"
            aria-label="Express DataGh Home"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 36 30"
              className="pointer-events-none absolute -top-2 -left-2 w-6 h-5 sm:w-7 sm:h-6 -rotate-12 drop-shadow-[0_2px_4px_rgba(220,38,38,0.28)] z-10"
            >
              <path
                d="M7 22 C9 10, 19 4, 30 8 C26 11, 25 16, 26 22 Z"
                fill="#DC2626"
              />
              <path
                d="M7 22 C13 19, 20 19, 26 22 C24 25, 9 25, 7 22 Z"
                fill="#FFFFFF"
              />
              <rect x="6" y="20" width="21" height="4.5" rx="2.25" fill="#FFFFFF" />
              <circle cx="31" cy="8.5" r="3.2" fill="#FFFFFF" />
            </svg>
            <Image
              src="/logo.png"
              alt="XpressDataGH - Buy Sell Exchange"
              width={180}
              height={49}
              className="h-8 sm:h-11 w-auto object-contain"
              priority
            />
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {pathname?.startsWith('/agent/dashboard') ? (
              <>
                {[
                  { id: 'dashboard', label: 'Dashboard' },
                  { id: 'products', label: 'Products' },
                  { id: 'transactions', label: 'Transactions' },
                  { id: 'withdrawals', label: 'Withdrawals' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent('xdg:agent-section', { detail: item.id })
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold text-slate-600 hover:bg-[#1677FF]/10 hover:text-[#1677FF] whitespace-nowrap transition-all duration-200"
                  >
                    {item.label}
                  </button>
                ))}
                <Link
                  href="/store?tier=agent"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-sm font-semibold text-slate-600 hover:bg-[#1677FF]/10 hover:text-[#1677FF] whitespace-nowrap transition-all duration-200"
                >
                  Agent Store
                </Link>
              </>
            ) : (
              links.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                      active
                        ? 'bg-[#071B3A] text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-200/60 hover:text-[#071B3A]'
                    }`}
                  >
                    {item.href === '/' && <Home className="w-3.5 h-3.5 shrink-0" />}
                    {item.label}
                  </Link>
                );
              })
            )}
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <NotificationBell />
            <button
              type="button"
              onClick={() => setTrackOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200/80 bg-[#F3F6FA]/90 hover:bg-slate-200/70 text-sm font-semibold text-[#071B3A] whitespace-nowrap transition-all active:scale-[0.98]"
            >
              <Search className="w-4 h-4 text-[#1677FF]" />
              Track Order
            </button>
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-semibold whitespace-nowrap shadow-sm shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
            >
              <Image
                src="/whatsapp.png"
                alt="WhatsApp"
                width={18}
                height={18}
                className="w-4 h-4 object-contain shrink-0"
              />
              24/7 Support
            </a>
          </div>

          <div className="md:hidden flex items-center gap-1.5">
            <NotificationBell />
            {pathname === '/' ? (
              <Link
                href="/store"
                aria-label="Store"
                title="Store"
                className="p-2 rounded-full bg-[#F3F6FA] text-[#071B3A] hover:bg-slate-200/70 transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
              </Link>
            ) : (
              <Link
                href="/"
                aria-label="Home"
                title="Home"
                className="p-2 rounded-full bg-[#F3F6FA] text-[#071B3A] hover:bg-slate-200/70 transition-colors"
              >
                <Home className="w-4 h-4" />
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              aria-expanded={open}
              className="relative p-2 rounded-full bg-[#F3F6FA] text-[#071B3A] hover:bg-slate-200/70 transition-all active:scale-95"
            >
              <span
                className={`block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  open ? 'rotate-90' : 'rotate-0'
                }`}
              >
                {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </span>
            </button>
          </div>
        </div>

        {/* Subtle Christmas Fairy Lights Garland along bottom of navbar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-2 flex items-end justify-between px-3 sm:px-6 overflow-hidden"
        >
          <span className="absolute inset-x-0 bottom-[3px] h-[1px] bg-gradient-to-r from-[#16A34A]/30 via-[#DC2626]/35 to-[#16A34A]/30" />
          {[
            '#DC2626',
            '#16A34A',
            '#FFCC00',
            '#00D9FF',
            '#DC2626',
            '#16A34A',
            '#FFCC00',
            '#00D9FF',
            '#DC2626',
            '#16A34A',
            '#FFCC00',
            '#DC2626',
            '#16A34A',
            '#FFCC00',
          ].map((color, idx) => (
            <span
              key={idx}
              className="relative w-1.5 h-1.5 rounded-full shrink-0"
              style={{
                backgroundColor: color,
                boxShadow: `0 0 6px ${color}`,
              }}
            />
          ))}
        </div>
      </header>

      {/* Animated Backdrop */}
      <div
        aria-hidden="true"
        onClick={() => setOpen(false)}
        className={`md:hidden fixed inset-0 z-40 bg-[#071B3A]/35 backdrop-blur-xs transition-opacity duration-300 ease-out ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Animated Floating Glass Mobile Sheet (Right-Aligned Popover) */}
      <div
        aria-hidden={!open}
        className={`md:hidden fixed right-3 top-20 z-50 w-[calc(100vw-1.5rem)] max-w-[330px] rounded-[26px] bg-white/95 backdrop-blur-2xl border border-slate-200/80 ring-1 ring-black/5 shadow-[0_24px_60px_rgba(7,27,58,0.22)] p-4 space-y-4 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-top-right ${
          open
            ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto'
            : 'opacity-0 -translate-y-2 scale-95 pointer-events-none'
        }`}
      >
        {/* Navigation Links */}
        <div className="space-y-1">
          {links.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-2xl text-sm font-bold transition-colors ${
                  active
                    ? 'bg-[#071B3A] text-white'
                    : 'text-[#071B3A] hover:bg-[#F3F6FA]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      active ? 'bg-white/15 text-[#00D9FF]' : 'bg-[#F3F6FA] text-[#1677FF]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </span>
                  {item.label}
                </span>
                <ChevronRight className={`w-4 h-4 ${active ? 'text-white/70' : 'text-slate-400'}`} />
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setTrackOpen(true);
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-2xl text-sm font-bold text-[#071B3A] hover:bg-[#F3F6FA] transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="w-8 h-8 rounded-xl bg-[#F3F6FA] text-[#1677FF] flex items-center justify-center">
                <Search className="w-4 h-4" />
              </span>
              Track Order
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>
        </div>

        {/* Grouped Preferences Card */}
        <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/70 divide-y divide-slate-200/70">
          <div className="flex items-center justify-between gap-3 px-3.5 py-3">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#16A34A] shrink-0" />
              <div>
                <p className="text-xs font-bold text-[#071B3A]">Already Joined Channel</p>
                <p className="text-[11px] text-slate-500">Stop join-channel alerts</p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={alreadyJoined}
              aria-label="Already Joined Channel"
              onClick={toggleAlreadyJoined}
              className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
                alreadyJoined ? 'bg-[#16A34A]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                  alreadyJoined ? 'translate-x-5.5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Compact Join Channel (Left) & Contact Support (Right) */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href={BRAND_INFO.whatsappChannelUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs font-bold whitespace-nowrap shadow-sm transition-all active:scale-[0.98]"
          >
            <Image
              src="/whatsapp.png"
              alt="WhatsApp Channel"
              width={16}
              height={16}
              className="w-4 h-4 object-contain shrink-0"
            />
            Join Channel
          </a>
          <a
            href={BRAND_INFO.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold whitespace-nowrap shadow-sm shadow-[#16A34A]/20 transition-all active:scale-[0.98]"
          >
            <Image
              src="/whatsapp.png"
              alt="WhatsApp Support"
              width={16}
              height={16}
              className="w-4 h-4 object-contain shrink-0"
            />
            Contact Support
          </a>
        </div>
      </div>

      <TrackOrderModal open={trackOpen} onClose={() => setTrackOpen(false)} />
    </>
  );
}