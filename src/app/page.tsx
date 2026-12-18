import Link from 'next/link';
import { ArrowRight, Zap, ShieldCheck, CheckCircle2, Smartphone, FileText } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-10 sm:py-14 space-y-10">
      <section className="rounded-3xl bg-[#071B3A] text-white p-8 sm:p-12 shadow-xl shadow-[#071B3A]/15 border border-[#145DA0]/30">
        <div className="max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#00D9FF] text-xs font-bold">
            <Zap className="w-3.5 h-3.5 fill-current" />
            24/7 Automated Ghana Telecom Store
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
            Fast, Reliable Data Bundles &amp; Digital Services in Ghana.
          </h1>

          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            Instant guest checkout via Paystack &amp; MTN MoMo, plus discounted wallet rates for
            registered agents across MTN, Telecel, and AirtelTigo.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/buy"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-sm font-bold whitespace-nowrap shadow-lg shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
            >
              Open Data Store
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/mtnup2u"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-slate-100 text-[#071B3A] text-sm font-bold whitespace-nowrap transition-all active:scale-[0.98]"
            >
              <ShieldCheck className="w-4 h-4 text-[#1677FF]" />
              MTN Up2U &amp; Line Check
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="rounded-[22px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.05)]">
          <div className="w-10 h-10 rounded-xl bg-[#16A34A]/10 text-[#16A34A] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-base text-[#071B3A]">Retail &amp; Agent Pricing</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Buy instantly as a guest or switch to Agent Tier for wholesale wallet discounts.
          </p>
        </div>

        <div className="rounded-[22px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.05)]">
          <div className="w-10 h-10 rounded-xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-base text-[#071B3A]">All Networks &amp; Services</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Non-Expiry &amp; 90-Day Data, Mashup, Airtime, Bulk SMS, WAEC/BECE &amp; TV subscriptions.
          </p>
        </div>

        <div className="rounded-[22px] bg-white/90 backdrop-blur-xl border border-slate-200/80 p-6 space-y-2.5 shadow-[0_8px_30px_rgba(7,27,58,0.05)]">
          <div className="w-10 h-10 rounded-xl bg-[#071B3A]/8 text-[#071B3A] flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-base text-[#071B3A]">Live Status &amp; Receipts</h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Track delivery states (PROCESSING, ON HOLD, DELIVERED) and download instant receipts.
          </p>
        </div>
      </section>
    </div>
  );
}