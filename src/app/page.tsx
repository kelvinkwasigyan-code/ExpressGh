import Link from 'next/link';
import { ArrowRight, Zap, Wifi, ShieldCheck, CheckCircle2, Smartphone, Download } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 space-y-10">
      <section className="rounded-3xl bg-[#071B3A] circuit-bg text-white p-8 sm:p-12 border border-[#145DA0]/40 shadow-xl space-y-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1677FF] text-white text-xs font-extrabold whitespace-nowrap">
            <Zap className="w-3.5 h-3.5 text-[#00D9FF] fill-current" />
            {BRAND_INFO.name}
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#00D9FF] text-xs font-bold whitespace-nowrap">
            24/7 Automated Group-Share API
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
          Fast Ghanaian Data Bundles, Airtime, Bulk SMS &amp; Digital Services
        </h1>
        <p className="text-slate-300 text-base max-w-2xl">
          Instant guest checkout for Direct Retail Buyers and discounted wallet pricing for
          Registered Agents across MTN, Telecel, and AirtelTigo.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/buy"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap transition-colors"
          >
            <Wifi className="w-4 h-4 text-[#00D9FF]" />
            Buy Data &amp; Services
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/mtnup2u"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white hover:bg-slate-100 text-[#071B3A] text-sm font-bold whitespace-nowrap transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#1677FF]" />
            MTN Up2U &amp; Line Check
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2">
          <CheckCircle2 className="w-6 h-6 text-[#16A34A]" />
          <h2 className="font-extrabold text-base text-[#071B3A]">Retail &amp; Agent Tiers</h2>
          <p className="text-sm text-slate-600">
            Guests buy instantly via Paystack / MoMo; Agents unlock discounted reseller rates &amp; wallet checkout.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2">
          <Smartphone className="w-6 h-6 text-[#1677FF]" />
          <h2 className="font-extrabold text-base text-[#071B3A]">All Telecom &amp; Digital Products</h2>
          <p className="text-sm text-slate-600">
            Non-Expiry &amp; 90-Day Data, Mashup, Bulk SMS, Airtime, WAEC/BECE Checkers, TV &amp; Gift Cards.
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-2">
          <Download className="w-6 h-6 text-[#145DA0]" />
          <h2 className="font-extrabold text-base text-[#071B3A]">Live Tracking &amp; Receipts</h2>
          <p className="text-sm text-slate-600">
            Track delivery states (PROCESSING, ON HOLD, DELIVERED) and download automated receipts.
          </p>
        </div>
      </section>
    </div>
  );
}