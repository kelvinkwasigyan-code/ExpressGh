'use client';

import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';

interface Flake {
  id: number;
  left: string;
  size: number;
  duration: string;
  delay: string;
  drift: string;
  opacity: number;
}

// Deterministic flake positions so there is zero hydration/randomness churn
const FLAKES: Flake[] = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${((i * 41 + 7) % 96) + 2}%`,
  size: 4 + (i % 4) * 2,
  duration: `${10 + (i % 6) * 2.2}s`,
  delay: `${-((i * 1.7) % 12)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 10)}px`,
  opacity: 0.32 + (i % 4) * 0.11,
}));

export function SnowfallOverlay() {
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    function sync() {
      try {
        setEnabled(window.localStorage.getItem('xdg_snow_enabled') !== '0');
      } catch {
        setEnabled(true);
      }
    }
    const t = setTimeout(sync, 0);
    window.addEventListener('xdg:snow-changed', sync);
    return () => {
      clearTimeout(t);
      window.removeEventListener('xdg:snow-changed', sync);
    };
  }, []);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="absolute top-0 rounded-full bg-[#1677FF]/25 ring-1 ring-white/70 animate-snow-fall"
          style={
            {
              left: f.left,
              width: `${f.size}px`,
              height: `${f.size}px`,
              '--snow-duration': f.duration,
              '--snow-delay': f.delay,
              '--snow-drift': f.drift,
              '--snow-opacity': f.opacity,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}