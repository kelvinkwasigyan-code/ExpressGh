'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { isAgentSubdomainHost } from '@/lib/domain';

export function SplashScreen() {
  const pathname = usePathname();
  const isAdminRoute = Boolean(pathname?.toLowerCase().startsWith('/dagodzoisxpressdataghadmin'));
  const isAgentStorePath = Boolean(pathname?.startsWith('/s/'));
  const [isAgentSubdomain, setIsAgentSubdomain] = useState(false);
  const [fading, setFading] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (isAgentSubdomainHost(window.location.hostname)) {
      setIsAgentSubdomain(true);
      setGone(true);
      return;
    }
    const fadeTimer = setTimeout(() => setFading(true), 850);
    const removeTimer = setTimeout(() => setGone(true), 1250);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (gone || isAgentStorePath || isAgentSubdomain) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#F3F6FA] transition-opacity duration-400 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`flex flex-col items-center gap-4 transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          fading ? 'scale-105' : 'scale-100'
        }`}
      >
        <div className="animate-splash-pulse flex flex-col items-center gap-2">
          <Image
            src="/logo.png"
            alt="XpressDataGH"
            width={240}
            height={65}
            className="h-14 sm:h-16 w-auto object-contain"
            priority
          />
          {isAdminRoute && (
            <span className="px-3 py-1 rounded-full bg-[#071B3A] text-[#00D9FF] text-xs font-extrabold tracking-wide uppercase">
              Administrative Console
            </span>
          )}
        </div>

        {/* Sleek Apple-style progress bar */}
        <div className="w-36 h-1 rounded-full bg-slate-200/90 overflow-hidden">
          <div className="h-full w-full rounded-full bg-[linear-gradient(90deg,#071B3A_0%,#1677FF_60%,#00D9FF_100%)] animate-splash-progress" />
        </div>
      </div>
    </div>
  );
}