'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';

export function SplashScreen() {
  const [fading, setFading] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const fadeTimer = setTimeout(() => setFading(true), 650);
    const removeTimer = setTimeout(() => setGone(true), 1050);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, []);

  if (gone) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#F3F6FA] transition-opacity duration-400 ease-out ${
        fading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div
        className={`transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          fading ? 'scale-105' : 'scale-100'
        }`}
      >
        <Image
          src="/logo.png"
          alt="XpressDataGH"
          width={240}
          height={65}
          className="h-14 sm:h-16 w-auto object-contain"
          priority
        />
      </div>
    </div>
  );
}