'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Mail, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';
import { isAgentSubdomainHost } from '@/lib/domain';

export function SiteFooter() {
  const pathname = usePathname();
  const [isAgentSubdomain, setIsAgentSubdomain] = useState(false);

  useEffect(() => {
    if (isAgentSubdomainHost(window.location.hostname)) {
      setIsAgentSubdomain(true);
    }
  }, []);

  if (
    pathname?.startsWith('/agent') ||
    pathname?.startsWith('/s/') ||
    pathname?.toLowerCase().startsWith('/dagodzoisxpressdataghadmin') ||
    isAgentSubdomain
  ) {
    return null;
  }

  return (
    <footer className="bg-[#F3F6FA] px-4 pt-6 pb-8">
      <div className="max-w-5xl mx-auto rounded-[28px] bg-[#071B3A] text-white p-6 sm:p-8 shadow-[0_16px_44px_rgba(7,27,58,0.16)] border border-[#145DA0]/40 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-6 items-start">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-2.5">
            <Link href="/store" className="inline-flex items-center">
              <div className="bg-white rounded-xl px-3 py-1.5 shadow-xs">
                <Image
                  src="/logo.png"
                  alt="XpressDataGH - Buy Sell Exchange"
                  width={150}
                  height={40}
                  className="h-8 w-auto object-contain"
                />
              </div>
            </Link>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-sm">
              Automated Ghanaian telecom bundles, Bulk SMS, WAEC/BECE checkers &amp; digital
              services with instant receipts.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="px-2.5 py-1 rounded-full bg-[#FFCC00] text-[#071B3A] text-[10px] font-extrabold">
                MTN
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#D91E2A] text-white text-[10px] font-extrabold">
                Telecel
              </span>
              <span className="px-2.5 py-1 rounded-full bg-[#1677FF] text-white text-[10px] font-extrabold">
                AirtelTigo
              </span>
            </div>
          </div>

          {/* Services */}
          <div className="lg:col-span-3 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Services
            </p>
            <div className="flex flex-col gap-1.5 text-xs sm:text-sm font-medium text-slate-300">
              <Link href="/store" className="hover:text-[#00D9FF] transition-colors">
                Non-Expiry &amp; 90-Day Data
              </Link>
              <Link href="/store#digital" className="hover:text-[#00D9FF] transition-colors">
                MTN Mashup &amp; Airtime
              </Link>
              <Link href="/store#digital" className="hover:text-[#00D9FF] transition-colors">
                WAEC / BECE Checkers
              </Link>
              <Link href="/store#digital" className="hover:text-[#00D9FF] transition-colors">
                Bulk SMS Packages
              </Link>
            </div>
          </div>

          {/* Platform */}
          <div className="lg:col-span-2 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Platform
            </p>
            <div className="flex flex-col gap-1.5 text-xs sm:text-sm font-medium text-slate-300">
              <Link href="/" className="hover:text-[#00D9FF] transition-colors">
                Home
              </Link>
              <Link href="/store" className="hover:text-[#00D9FF] transition-colors">
                Data Store
              </Link>
              <Link href="/agent" className="hover:text-[#00D9FF] transition-colors">
                Agent Portal
              </Link>
              <Link href="/terms" className="hover:text-[#00D9FF] transition-colors">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-[#00D9FF] transition-colors">
                Privacy
              </Link>
            </div>
          </div>

          {/* Support */}
          <div className="lg:col-span-3 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              24/7 Support
            </p>
            <a
              href={`mailto:${BRAND_INFO.supportEmail}`}
              className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-300 hover:text-[#00D9FF] transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-[#00D9FF] shrink-0" />
              <span className="truncate">{BRAND_INFO.supportEmail}</span>
            </a>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-green-700 text-xs font-bold text-white whitespace-nowrap transition-colors"
              >
                <Image
                  src="/whatsapp.png"
                  alt="WhatsApp"
                  width={16}
                  height={16}
                  className="w-4 h-4 object-contain shrink-0"
                />
                WhatsApp {BRAND_INFO.whatsappDisplay}
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white/10 text-[11px] font-semibold text-slate-200 whitespace-nowrap">
                <ShieldCheck className="w-3 h-3 text-[#00D9FF]" />
                Paystack &amp; MoMo
              </span>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>&copy; 2026 {BRAND_INFO.name}. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <Link href="/terms" className="hover:text-[#00D9FF] transition-colors">
              Terms
            </Link>
            <span>&bull;</span>
            <Link href="/privacy" className="hover:text-[#00D9FF] transition-colors">
              Privacy
            </Link>
            <span>&bull;</span>
            <span>24/7 Automated Delivery &bull; Ghana</span>
          </div>
        </div>
      </div>
    </footer>
  );
}