'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X, Search, Home, Snowflake } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BRAND_INFO } from '@/lib/store';
import { TrackOrderModal } from '@/components/TrackOrderModal';
import { NotificationBell } from '@/components/NotificationBell';

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [trackOpen, setTrackOpen] = useState(false);
  const [alreadyJoined, setAlreadyJoined] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setAlreadyJoined(window.localStorage.getItem('xdg_channel_joined') === '1');
        setSnowEnabled(window.localStorage.getItem('xdg_snow_enabled') !== '0');
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function toggleSnow() {
    const next = !snowEnabled;
    setSnowEnabled(next);
    try {
      window.localStorage.setItem('xdg_snow_enabled', next ? '1' : '0');
      window.dispatchEvent(new CustomEvent('xdg:snow-changed'));
    } catch {
      // ignore
    }
  }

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
    { href: '/', label: 'Home' },
    { href: '/buy', label: 'Store' },
    { href: '/agent', label: 'Agent Portal' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl text-[#071B3A] border-b border-slate-200/70">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
          <Link href="/buy" className="flex items-center shrink-0" aria-label="Express DataGh Store">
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
            })}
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
            <Link
              href="/"
              aria-label="Home"
              title="Home"
              className={`p-2 rounded-full transition-colors ${
                pathname === '/'
                  ? 'bg-[#071B3A] text-white'
                  : 'bg-[#F3F6FA] text-[#071B3A] hover:bg-slate-200/70'
              }`}
            >
              <Home className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label="Toggle Menu"
              className="p-2 rounded-lg text-[#071B3A] hover:bg-slate-100"
            >
              {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {open && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {links.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold ${
                  pathname === item.href
                    ? 'bg-[#071B3A] text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.href === '/' && <Home className="w-4 h-4 shrink-0" />}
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
              <Image
                src="/whatsapp.png"
                alt="WhatsApp"
                width={18}
                height={18}
                className="w-4 h-4 object-contain shrink-0"
              />
              WhatsApp {BRAND_INFO.whatsappDisplay}
            </a>

            {/* Already Joined Channel Toggle */}
            <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between gap-3 px-3 py-2">
              <div>
                <p className="text-xs font-bold text-[#071B3A]">Already Joined Channel</p>
                <p className="text-[11px] text-slate-500">Stop join-channel alerts</p>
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

            {/* Festive Snow Toggle */}
            <div className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="flex items-center gap-2">
                <Snowflake className="w-4 h-4 text-[#1677FF] shrink-0" />
                <div>
                  <p className="text-xs font-bold text-[#071B3A]">Festive Snow</p>
                  <p className="text-[11px] text-slate-500">Christmas snowfall effect</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={snowEnabled}
                aria-label="Festive Snow"
                onClick={toggleSnow}
                className={`relative w-11 h-6 rounded-full transition-colors duration-200 shrink-0 ${
                  snowEnabled ? 'bg-[#1677FF]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                    snowEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        )}
      </header>

      <TrackOrderModal open={trackOpen} onClose={() => setTrackOpen(false)} />
    </>
  );
}