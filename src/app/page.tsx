import Link from 'next/link';
import {
  ArrowRight,
  Zap,
  Wifi,
  Smartphone,
  Tv,
  FileText,
  Wallet,
  TrendingUp,
  MessageSquare,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export default function HomePage() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 sm:py-12 space-y-12">
      {/* Welcoming Hero */}
      <section className="rounded-[32px] bg-[#071B3A] text-white p-8 sm:p-12 shadow-[0_20px_54px_rgba(7,27,58,0.18)] border border-[#145DA0]/35">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 text-[#00D9FF] text-xs font-bold">
            <Zap className="w-3.5 h-3.5 fill-current" />
            Welcome to XpressDataGH &bull; 24/7 Automated
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
            Fast, Reliable Data Bundles &amp; Digital Services in Ghana.
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Buy Non-Expiry &amp; 90-Day data for MTN, Telecel, and AirtelTigo, plus Airtime,
            Mashup, Bulk SMS, WAEC/BECE checkers, TV subscriptions, and Gift Cards—delivered
            automatically in minutes.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/buy"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap shadow-lg shadow-[#1677FF]/30 transition-all active:scale-[0.98]"
            >
              Buy Data Now
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#become-agent"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white/10 hover:bg-white/15 text-white text-sm font-bold whitespace-nowrap transition-all active:scale-[0.98]"
            >
              Explore Agent Benefits
            </a>
          </div>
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
            Reseller &amp; Agent Program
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
          <Link
            href="/buy"
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-[#071B3A] text-sm font-bold whitespace-nowrap transition-all active:scale-[0.98]"
          >
            Buy Data Now
          </Link>
        </div>
      </section>
    </div>
  );
}