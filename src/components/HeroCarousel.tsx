'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Zap, TrendingUp, Wallet } from 'lucide-react';

interface Slide {
  id: string;
  badge: string;
  icon: 'zap' | 'trending' | 'wallet';
  image: string;
  imagePosition: string;
  title: string;
  description: string;
  highlights: string[];
}

const SLIDES: Slide[] = [
  {
    id: 'storefront',
    badge: 'Welcome to XpressDataGH • 24/7 Automated',
    icon: 'zap',
    image: '/banner-1.jpg',
    imagePosition: 'object-cover object-[center_22%]',
    title: 'Fast Data Bundles & Digital Services in Ghana.',
    description:
      'Buy Non-Expiry & 90-Day data for MTN, Telecel, and AirtelTigo, plus Airtime, Mashup, Bulk SMS, WAEC/BECE checkers, TV, and Gift Cards.',
    highlights: ['MTN • Telecel • AirtelTigo', 'Paystack & MTN MoMo', 'Instant Receipts'],
  },
  {
    id: 'agent-rates',
    badge: 'Agent Program • Wholesale Margins',
    icon: 'trending',
    image: '/banner-2.jpg',
    imagePosition: 'object-cover object-center',
    title: 'Unlock Discounted Agent Rates.',
    description:
      'Register as an XpressDataGH Agent to access lower wholesale pricing on every data bundle and digital service—built to maximize your daily profit.',
    highlights: ['Lower Bundle Cost', 'Sell to Customers 24/7', 'Automated Delivery'],
  },
  {
    id: 'agent-wallet',
    badge: 'Agent Tools • 0% Fee Checkout',
    icon: 'wallet',
    image: '/banner-3.jpg',
    imagePosition: 'object-cover object-[center_20%]',
    title: '0% Fee Agent Wallet & Customer Bulk SMS.',
    description:
      'Fund your Agent Wallet once and fulfill multiple customer orders with zero per-order gateway fees, plus discounted Bulk SMS to reach your buyers.',
    highlights: ['0% Wallet Fee', 'Agent Bulk SMS', 'Live Order Tracking'],
  },
];

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [paused]);

  const active = SLIDES[index];

  const renderIcon = (type: Slide['icon']) => {
    if (type === 'trending') return <TrendingUp className="w-3.5 h-3.5" />;
    if (type === 'wallet') return <Wallet className="w-3.5 h-3.5" />;
    return <Zap className="w-3.5 h-3.5 fill-current" />;
  };

  return (
    <section
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative rounded-[24px] sm:rounded-[28px] bg-[#071B3A] text-white px-5 py-6 sm:px-9 sm:py-8 shadow-[0_18px_48px_rgba(7,27,58,0.18)] border border-[#145DA0]/35 overflow-hidden"
    >
      {/* Background Image + Lighter Eased Gradient Scrim */}
      <Image
        key={`bg-${active.id}`}
        src={active.image}
        alt={active.title}
        fill
        priority
        className={`${active.imagePosition} opacity-90 sm:opacity-95 transition-opacity duration-500`}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,27,58,0.30)_0%,rgba(7,27,58,0.65)_55%,rgba(7,27,58,0.80)_100%)] sm:bg-[linear-gradient(95deg,rgba(7,27,58,0.78)_0%,rgba(7,27,58,0.48)_48%,rgba(7,27,58,0.10)_100%)]"
      />

      {/* Foreground Content */}
      <div className="relative z-10">
        <div key={active.id} className="max-w-xl space-y-3.5 animate-tab-enter">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#071B3A]/60 backdrop-blur-md border border-white/15 text-[#00D9FF] text-xs font-bold">
            {renderIcon(active.icon)}
            <span>{active.badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-[1.15] drop-shadow-[0_2px_10px_rgba(7,27,58,0.65)]">
            {active.title}
          </h1>

          <p className="text-slate-100 text-sm sm:text-base leading-relaxed drop-shadow-[0_1px_6px_rgba(7,27,58,0.65)]">
            {active.description}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {active.highlights.map((item) => (
              <span
                key={item}
                className="px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-white whitespace-nowrap"
              >
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-5 pt-4 border-t border-white/15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Banner slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => setIndex(i)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  i === index ? 'w-7 bg-[#00D9FF]' : 'w-2 bg-white/35 hover:bg-white/60'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              aria-label="Previous slide"
              onClick={() => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length)}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Next slide"
              onClick={() => setIndex((prev) => (prev + 1) % SLIDES.length)}
              className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md text-white transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}