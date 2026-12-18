import Link from 'next/link';
import Image from 'next/image';
import { MessageCircle, Mail, ShieldCheck, Clock } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export function SiteFooter() {
  return (
    <footer className="bg-white/90 backdrop-blur-xl border-t border-slate-200/80 text-[#071B3A]">
      <div className="max-w-6xl mx-auto px-4 py-10 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Brand */}
          <div className="md:col-span-5 space-y-3">
            <Link href="/buy" className="inline-flex items-center">
              <Image
                src="/logo.png"
                alt="XpressDataGH - Buy Sell Exchange"
                width={160}
                height={43}
                className="h-9 w-auto object-contain"
              />
            </Link>
            <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
              Automated Ghanaian telecom bundles, Mashup, Bulk SMS, WAEC/BECE checkers, and TV
              subscriptions with instant receipt generation.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#16A34A]/10 text-[#16A34A] text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
              24/7 Automated Delivery Active
            </div>
          </div>

          {/* Quick Links */}
          <div className="md:col-span-3 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Platform
            </p>
            <ul className="space-y-2 text-sm font-medium text-slate-600">
              <li>
                <Link href="/buy" className="hover:text-[#1677FF] transition-colors">
                  Data Bundles &amp; Services
                </Link>
              </li>
              <li>
                <Link href="/mtnup2u" className="hover:text-[#1677FF] transition-colors">
                  MTN Up2U Direct
                </Link>
              </li>
              <li>
                <Link href="/" className="hover:text-[#1677FF] transition-colors">
                  Overview
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Payments */}
          <div className="md:col-span-4 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
              24/7 Support &amp; Payments
            </p>
            <div className="space-y-2 text-sm text-slate-600">
              <a
                href={`mailto:${BRAND_INFO.supportEmail}`}
                className="flex items-center gap-2 hover:text-[#071B3A] transition-colors"
              >
                <Mail className="w-4 h-4 text-[#1677FF] shrink-0" />
                <span>{BRAND_INFO.supportEmail}</span>
              </a>
              <p className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#145DA0] shrink-0" />
                <span>Operating Hours: {BRAND_INFO.hours}</span>
              </p>
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2">
              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#16A34A] hover:bg-green-700 text-white text-xs font-bold whitespace-nowrap shadow-xs transition-all active:scale-[0.98]"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp {BRAND_INFO.whatsappDisplay}
              </a>
              <span className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-[#F3F6FA] border border-slate-200 text-xs font-semibold text-[#071B3A] whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-[#1677FF]" />
                Paystack &amp; MoMo
              </span>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-slate-500">
          <p>
            &copy; 2026 {BRAND_INFO.name} ({BRAND_INFO.domain}). All rights reserved.
          </p>
          <p>Delivery States: PROCESSING &bull; ON HOLD &bull; DELIVERED</p>
        </div>
      </div>
    </footer>
  );
}