'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

const SLIDES = [
  {
    id: 'buy-data',
    image: '/home-hero.jpg',
    alt: 'XpressDataGH - Buy Data & Airtime Instantly! Fast. Secure. Affordable.',
    cta: 'Buy Data Now',
    href: '/store',
  },
  {
    id: 'agent',
    image: '/hero-agent.jpg',
    alt: 'Become an Agent - Sell Data, Airtime & Mobile Money with XpressDataGH',
    cta: 'Become a Reseller',
    href: '/agent',
  },
  {
    id: 'checkers-tv',
    image: '/hero-checkers.jpg',
    alt: 'Checkers & TV - WAEC & BECE Result Checkers, TV Subscriptions & Streaming',
    cta: 'Buy Checkers & TV',
    href: '/store?tab=digital',
  },
  {
    id: 'mtn-mashup',
    image: '/hero-mashup.jpg',
    alt: 'NEW MTN MashUp Packs - Data, calls and SMS in one pack',
    cta: 'Buy MTN MashUp',
    href: '/store?tab=digital&filter=mashup',
  },
];

export function HomeHeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [paused]);

  const active = SLIDES[index];

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="w-full md:max-w-[680px] mx-auto space-y-3"
      aria-roledescription="carousel"
      aria-label="XpressDataGH highlights"
    >
      <div className="relative aspect-[4/3] rounded-[24px] sm:rounded-[28px] overflow-hidden border border-slate-200/80 bg-[#EAF2FF] shadow-[0_18px_48px_rgba(7,27,58,0.14)]">
        <div
          className="flex h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
          style={{ transform: `translate3d(-${index * 100}%, 0, 0)` }}
        >
          {SLIDES.map((slide, i) => (
            <div
              key={slide.id}
              aria-hidden={i !== index}
              className={`relative h-full w-full shrink-0 transition-all duration-700 ease-out ${
                i === index ? 'scale-100 opacity-100' : 'scale-[0.97] opacity-85'
              }`}
            >
              <Image
                src={slide.image}
                alt={slide.alt}
                fill
                priority={i === 0}
                sizes="(min-width: 768px) 680px, 100vw"
                className="object-contain"
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous slide"
          onClick={() => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
          className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-md border border-white/90 text-[#071B3A] shadow-sm flex items-center justify-center hover:bg-white transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          aria-label="Next slide"
          onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/80 backdrop-blur-md border border-white/90 text-[#071B3A] shadow-sm flex items-center justify-center hover:bg-white transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose slide">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={slide.cta}
              onClick={() => setIndex(i)}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? 'w-7 bg-[#1677FF]' : 'w-2 bg-slate-300 hover:bg-slate-400'
              }`}
            />
          ))}
        </div>

        <Link
          key={active.id}
          href={active.href}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-md shadow-[#1677FF]/25 transition-colors active:scale-[0.98] animate-tab-enter"
        >
          {active.cta}
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </section>
  );
}