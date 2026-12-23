import Image from 'next/image';
import Link from 'next/link';
import { HomeHeroCarousel } from '@/components/HomeHeroCarousel';
import {
  ArrowRight,
  Wifi,
  Smartphone,
  Tv,
  FileText,
  Wallet,
  TrendingUp,
  MessageSquare,
  Clock,
  ShieldCheck,
  Radio,
  Layers,
  UserCheck,
  RefreshCw,
  CheckCircle2,
} from 'lucide-react';
import { BRAND_INFO, formatGHS } from '@/lib/store';
import { getMergedCatalogBundles } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

const HOME_NETWORK_PACKAGES = [
  {
    network: 'YELLO' as const,
    name: 'MTN',
    logo: '/networks/mtn.jpg',
    href: '/store',
    ringClass: 'hover:border-[#FFCC00] focus-visible:ring-[#FFCC00]',
  },
  {
    network: 'TELECEL' as const,
    name: 'Telecel',
    logo: '/networks/telecel.jpg',
    href: '/store',
    ringClass: 'hover:border-[#E11D48]/60 focus-visible:ring-[#E11D48]',
  },
  {
    network: 'AIRTELTIGO' as const,
    name: 'AirtelTigo',
    logo: '/networks/at.png',
    href: '/store',
    ringClass: 'hover:border-[#1677FF]/60 focus-visible:ring-[#1677FF]',
  },
];

export default async function HomePage() {
  const liveBundles = await getMergedCatalogBundles({ includeInactive: false });
  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-8">
      {/* Homepage Hero Carousel */}
      <HomeHeroCarousel />

      {/* Our Data Bundles */}
      <section className="rounded-[26px] bg-white/95 backdrop-blur-xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_10px_30px_rgba(7,27,58,0.06)] space-y-5">
          <div className="flex items-center justify-center gap-3">
            <span className="h-[1px] flex-1 max-w-[90px] bg-gradient-to-r from-transparent to-[#1677FF]/50" />
            <h2 className="text-lg sm:text-xl font-extrabold text-[#071B3A] whitespace-nowrap">
              Our Data Bundles
            </h2>
            <span className="h-[1px] flex-1 max-w-[90px] bg-gradient-to-l from-transparent to-[#1677FF]/50" />
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {HOME_NETWORK_PACKAGES.map((pkg) => {
              const items = liveBundles.filter(
                (b) =>
                  b.network === pkg.network &&
                  (b.category === 'non_expiry_data' || b.category === '90_day_data')
              ).slice(0, 3);

              return (
                <div
                  key={pkg.network}
                  className={`min-w-0 rounded-2xl bg-[#F8FAFC] border border-slate-200/90 p-2.5 sm:p-4 flex flex-col justify-between gap-3 sm:gap-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${pkg.ringClass}`}
                >
                  <div className="space-y-2.5 sm:space-y-3">
                    <div className="flex justify-center">
                      <div className="w-12 h-9 sm:w-16 sm:h-12 rounded-xl overflow-hidden bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center p-1">
                        <Image
                          src={pkg.logo}
                          alt={`${pkg.name} Data Bundles`}
                          width={64}
                          height={48}
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>

                    <div className="space-y-1 sm:space-y-1.5 text-center">
                      {items.map((item) => {
                        const priceVal = item.promoPrice ?? item.retailPrice;
                        const mobilePrice = `GHS ${Number(priceVal.toFixed(2))}`;
                        return (
                          <p
                            key={item.id}
                            className="text-[10px] sm:text-xs font-bold text-[#071B3A] tabular-nums slashed-zero leading-tight whitespace-nowrap"
                          >
                            {item.volumeLabel} &mdash;{' '}
                            <span className="text-[#1677FF]">
                              <span className="sm:hidden">{mobilePrice}</span>
                              <span className="hidden sm:inline">{formatGHS(priceVal)}</span>
                            </span>
                          </p>
                        );
                      })}
                    </div>
                  </div>

                  {items.length > 0 && items.every((b) => b.outOfStock) ? (
                    <span className="w-full inline-flex items-center justify-center py-2 px-2 sm:py-2.5 sm:px-4 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] sm:text-xs font-bold whitespace-nowrap">
                      {items[0]?.restockLabel || 'Now Restocking...'}
                    </span>
                  ) : (
                    <Link
                      href={pkg.href}
                      className="w-full inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-2 sm:py-2.5 sm:px-4 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-[11px] sm:text-xs font-bold whitespace-nowrap shadow-sm shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
                    >
                      Buy Now
                      <ArrowRight className="hidden sm:inline w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>
      </section>

      {/* Dedicated Quick Action Bar (Moved out of Banner) */}
      <section className="rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_10px_30px_rgba(7,27,58,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#071B3A]">
            Ready to get started?
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Buy data instantly as a guest or sign in as an agent for wholesale rates.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/store"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-md shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
          >
            Buy Data Now
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/agent"
            className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-all active:scale-[0.98]"
          >
            <ShieldCheck className="w-4 h-4 text-[#00D9FF]" />
            Become an Agent
          </Link>
        </div>
      </section>

      {/* What We Offer */}
      <section className="space-y-5">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#1677FF]">
            Everything on One Platform
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
            What You Can Do on XpressDataGH
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.04)]">
            <div className="w-10 h-10 rounded-xl bg-[#FFCC00]/25 text-[#071B3A] flex items-center justify-center">
              <Wifi className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#071B3A]">
              MTN, Telecel &amp; AirtelTigo Data
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Non-Expiry and 90-Day data bundles at affordable promo rates with instant guest
              checkout via Paystack &amp; MTN MoMo.
            </p>
          </div>

          <div className="rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.04)]">
            <div className="w-10 h-10 rounded-xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#071B3A]">
              Airtime, Mashup &amp; Bulk SMS
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Top up airtime across networks, grab MTN Mashup bundles, or send bulk SMS campaigns
              to your customers.
            </p>
          </div>

          <div className="rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.04)]">
            <div className="w-10 h-10 rounded-xl bg-[#145DA0]/10 text-[#145DA0] flex items-center justify-center">
              <Tv className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#071B3A]">
              WAEC/BECE, TV &amp; Gift Cards
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Purchase WAEC &amp; BECE result checker PINs, renew DStv/GOtv/StarTimes, and buy
              digital app gift cards anytime.
            </p>
          </div>

          <div className="rounded-[24px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.04)]">
            <div className="w-10 h-10 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-base text-[#071B3A]">
              Live Tracking &amp; Instant Receipts
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Track every order by phone number or reference and download branded receipts right
              after checkout.
            </p>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="rounded-[26px] bg-white/80 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold text-[#1677FF]">STEP 01</span>
            <h3 className="font-bold text-base text-[#071B3A]">Pick a Network &amp; Bundle</h3>
            <p className="text-sm text-slate-600">
              Choose MTN, Telecel, AirtelTigo, or any digital service from the store.
            </p>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold text-[#1677FF]">STEP 02</span>
            <h3 className="font-bold text-base text-[#071B3A]">Enter Name &amp; Number</h3>
            <p className="text-sm text-slate-600">
              Tap a card to open the checkout sheet, enter your name and recipient line.
            </p>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-extrabold text-[#1677FF]">STEP 03</span>
            <h3 className="font-bold text-base text-[#071B3A]">Pay &amp; Get Instant Delivery</h3>
            <p className="text-sm text-slate-600">
              Complete payment via MoMo, Paystack, or Wallet and download your receipt.
            </p>
          </div>
        </div>
      </section>

      {/* Merits of Becoming an Agent */}
      <section
        id="become-agent"
        className="rounded-[32px] bg-white/95 backdrop-blur-xl border border-slate-200/90 p-8 sm:p-10 shadow-[0_14px_40px_rgba(7,27,58,0.06)] space-y-8"
      >
        <div className="max-w-2xl space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1677FF]/10 text-[#1677FF] text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5" />
            Agent Program
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
            Why Become an XpressDataGH Agent?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
            Whether you sell to friends, students, or run a full data business, registering as an
            agent gives you wholesale pricing and tools built to maximize your profit.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">Discounted Wholesale Rates</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Access lower agent prices on every MTN, Telecel, and AirtelTigo bundle so you earn
                a margin on every sale.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">0% Fee Agent Wallet</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Top up your wallet once and place multiple customer orders instantly with zero
                per-order gateway fees.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#071B3A]/10 text-[#071B3A] flex items-center justify-center shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">Agent Bulk SMS Tools</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Reach your customer base with discounted bulk SMS packages right from the platform.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#145DA0]/10 text-[#145DA0] flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">24/7 Automated Delivery</h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Orders process automatically day and night with live tracking and downloadable
                customer receipts.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <Link
            href="/agent"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap shadow-md shadow-[#071B3A]/20 transition-all active:scale-[0.98]"
          >
            Become an Agent
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Why Data Delivery Can Sometimes Be Slow */}
      <section
        id="delivery-delays"
        className="rounded-[28px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-8 shadow-[0_10px_32px_rgba(7,27,58,0.05)] space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1677FF]">
              Delivery Transparency
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#071B3A]">
              Why Data Delivery Is Sometimes Slow
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
              Most bundles deliver within minutes, but occasional delays can happen due to telecom
              network and verification checks.
            </p>
          </div>
          <Link
            href="/store"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1677FF] hover:text-[#145DA0] whitespace-nowrap transition-colors"
          >
            Track or Buy Now
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFCC00]/25 text-[#071B3A] flex items-center justify-center shrink-0">
              <Radio className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">
                Telco Congestion &amp; Maintenance
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Peak evening hours or carrier maintenance on MTN, Telecel, or AirtelTigo can slow
                down how fast the network credits incoming bundles.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">
                Automated Batch Queueing
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                Discounted non-expiry bundles process in sequential portal batches. During promo
                rushes, orders wait briefly in queue before dispatch.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#145DA0]/10 text-[#145DA0] flex items-center justify-center shrink-0">
              <UserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">
                SIM &amp; Number Eligibility Checks
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                First-time numbers, ported SIMs, or lines with active network restrictions/airtime
                loans may pause briefly for automatic validation.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 sm:p-5 flex items-start gap-3.5">
            <div className="w-9 h-9 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center shrink-0">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#071B3A]">
                Payment Confirmation Sync
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                MoMo prompt approvals and Paystack callbacks occasionally take extra seconds to
                confirm before your order enters the delivery queue.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#071B3A] text-white px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <p className="text-slate-200 font-medium">
            Orders are never lost â€” track live progress anytime with your phone number or reference.
            Failed orders are refunded automatically.
          </p>
          <div className="flex items-center gap-3 shrink-0 font-bold">
            <Link href="/terms" className="text-[#00D9FF] hover:underline whitespace-nowrap">
              Terms of Service
            </Link>
            <span className="text-slate-500">&bull;</span>
            <Link href="/privacy" className="text-[#00D9FF] hover:underline whitespace-nowrap">
              Privacy Policy
            </Link>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="rounded-[26px] bg-white/95 backdrop-blur-xl border border-slate-200/80 p-5 sm:p-6 shadow-[0_10px_30px_rgba(7,27,58,0.06)] flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="space-y-3">
          <h2 className="text-lg font-extrabold text-[#071B3A]">Why Choose Us?</h2>
          <ul className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 sm:gap-5 text-xs sm:text-sm font-semibold text-[#071B3A]">
            {['Instant Delivery', 'Best Prices', '100% Secure', '24/7 Support'].map((benefit) => (
              <li key={benefit} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>

        <a
          href={BRAND_INFO.whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs sm:text-sm font-bold whitespace-nowrap shadow-sm transition-all active:scale-[0.98] shrink-0"
        >
          Contact Us
        </a>
      </section>
    </div>
  );
}