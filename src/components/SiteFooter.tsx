import Link from 'next/link';
import { MessageCircle, Mail, ArrowUpRight, Zap, ShieldCheck, Clock } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export function SiteFooter() {
  return (
    <footer className="bg-[#F3F6FA] px-4 pt-10 pb-10">
      <div className="max-w-6xl mx-auto rounded-[32px] bg-[#071B3A] text-white p-8 sm:p-12 shadow-[0_20px_54px_rgba(7,27,58,0.18)] border border-[#145DA0]/40 space-y-10">
        {/* Main 4-Column Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Brand & Status */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#1677FF] flex items-center justify-center shrink-0 shadow-md shadow-[#1677FF]/30">
                <Zap className="w-5 h-5 text-[#00D9FF] fill-current" />
              </div>
              <div>
                <p className="font-extrabold text-base tracking-tight">
                  {BRAND_INFO.name}
                </p>
                <p className="text-xs font-medium text-[#00D9FF]">{BRAND_INFO.domain}</p>
              </div>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              Ghana&apos;s automated telecom &amp; digital marketplace. Instant guest checkout and
              discounted reseller wallet pricing, backed by automated receipt generation.
            </p>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#16A34A]/15 border border-[#16A34A]/30 text-[#4ADE80] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#4ADE80]" />
              24/7 Automated Delivery Active
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Platform
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-slate-300">
              <li>
                <Link href="/" className="hover:text-[#00D9FF] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/buy" className="hover:text-[#00D9FF] transition-colors">
                  Data Store
                </Link>
              </li>
              <li>
                <Link href="/mtnup2u" className="hover:text-[#00D9FF] transition-colors">
                  MTN Up2U Direct
                </Link>
              </li>
              <li>
                <Link href="/agent" className="hover:text-[#00D9FF] transition-colors">
                  Become Agent
                </Link>
              </li>
            </ul>
          </div>

          {/* Networks & Services */}
          <div className="lg:col-span-3 space-y-3.5">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Products &amp; Networks
            </p>
            <ul className="space-y-2.5 text-sm font-medium text-slate-300">
              <li>MTN Non-Expiry &amp; 90-Day Data</li>
              <li>Telecel &amp; AirtelTigo Bundles</li>
              <li>Mashup, Airtime &amp; Bulk SMS</li>
              <li>WAEC / BECE, TV &amp; Gift Cards</li>
            </ul>
          </div>

          {/* Support & Payments */}
          <div className="lg:col-span-3 space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              24/7 Support
            </p>
            <div className="space-y-2.5 text-sm text-slate-300">
              <a
                href={`mailto:${BRAND_INFO.supportEmail}`}
                className="flex items-center gap-2 hover:text-[#00D9FF] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#00D9FF] shrink-0" />
                <span className="truncate">{BRAND_INFO.supportEmail}</span>
              </a>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#00D9FF] shrink-0" />
                <span>Support Hours: {BRAND_INFO.hours}</span>
              </p>
            </div>

            <div className="pt-1 flex flex-col items-start gap-2.5">
              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#16A34A] hover:bg-green-700 text-xs font-bold text-white whitespace-nowrap transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp {BRAND_INFO.whatsappDisplay}
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>

              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/10 text-xs font-semibold text-slate-200 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-[#00D9FF]" />
                Paystack &bull; MTN MoMo &bull; Wallet
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Meta Row */}
        <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-400">
          <p>
            &copy; 2026 {BRAND_INFO.name} ({BRAND_INFO.domain}). All rights reserved.
          </p>
          <p>Delivery States: PROCESSING &bull; ON HOLD &bull; DELIVERED</p>
        </div>
      </div>
    </footer>
  );
}