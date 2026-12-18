import Link from 'next/link';
import { MessageCircle, Mail, ArrowUpRight, Zap } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export function SiteFooter() {
  return (
    <footer className="bg-[#F3F6FA] px-4 pt-6 pb-8">
      <div className="max-w-5xl mx-auto rounded-[28px] bg-[#071B3A] text-white p-6 sm:p-8 shadow-[0_16px_44px_rgba(7,27,58,0.16)] border border-[#145DA0]/40 space-y-6">
        {/* Top Row: Brand & Horizontal Links */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#1677FF] flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4 text-[#00D9FF] fill-current" />
            </div>
            <div>
              <p className="font-extrabold text-sm tracking-tight">
                {BRAND_INFO.name} <span className="text-[#00D9FF] font-semibold">24/7</span>
              </p>
              <p className="text-xs text-slate-400">{BRAND_INFO.domain}</p>
            </div>
          </div>

          <nav className="flex flex-wrap items-center gap-2">
            <Link
              href="/buy"
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              Data Store
            </Link>
            <Link
              href="/mtnup2u"
              className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white whitespace-nowrap transition-colors"
            >
              MTN Up2U
            </Link>
            <a
              href={BRAND_INFO.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#16A34A] hover:bg-green-700 text-xs font-bold text-white whitespace-nowrap transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              {BRAND_INFO.whatsappDisplay}
              <ArrowUpRight className="w-3 h-3" />
            </a>
          </nav>
        </div>

        {/* Bottom Row: Contact & Meta */}
        <div className="pt-5 border-t border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-300">
          <a
            href={`mailto:${BRAND_INFO.supportEmail}`}
            className="inline-flex items-center gap-1.5 hover:text-[#00D9FF] transition-colors"
          >
            <Mail className="w-3.5 h-3.5 text-[#00D9FF]" />
            {BRAND_INFO.supportEmail}
          </a>

          <p className="text-slate-400">
            &copy; 2026 {BRAND_INFO.name} &bull; Paystack &amp; MTN MoMo &bull; Automated Receipts
          </p>
        </div>
      </div>
    </footer>
  );
}