import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export const metadata: Metadata = {
  title: 'Privacy Policy | XpressDataGH',
  description:
    'Learn how XpressDataGH collects, uses, and protects your phone number, order records, and payment details.',
  openGraph: {
    title: 'Privacy Policy | XpressDataGH',
    description:
      'Learn how XpressDataGH handles customer data, telecom fulfillment, and payment security.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Privacy Policy | XpressDataGH',
    description:
      'Learn how XpressDataGH handles customer data, telecom fulfillment, and payment security.',
  },
};

const SECTIONS = [
  {
    title: '1. Information We Collect',
    body: 'When you purchase a bundle or register as an agent, we collect only the details needed to fulfill your order: your name, recipient Ghana phone number, selected bundle/service, payment method, and order reference. For agents, we also store account login and wallet ledger records.',
  },
  {
    title: '2. How We Use Your Information',
    body: 'Your information is used strictly to verify recipient eligibility, dispatch data bundles or digital PINs, generate downloadable receipts, let you track order status, and send critical support updates when requested.',
  },
  {
    title: '3. Payment & Telecom Fulfillment Partners',
    body: 'Payments are processed securely through Paystack and Mobile Money providers. We do not store your MoMo PIN or full card details on our servers. Recipient phone numbers and bundle codes are shared with authorized telecom fulfillment gateways solely to deliver your purchase.',
  },
  {
    title: '4. Data Security & Retention',
    body: 'We use encrypted HTTPS transport, signed webhook verification, and access-controlled databases to protect order records. Transaction references are retained for order tracking, customer support, and accounting reconciliation.',
  },
  {
    title: '5. Local Browser Preferences',
    body: 'We may store lightweight preferences in your browser (such as your recent order receipts, notification preferences, or WhatsApp channel alert toggle) to improve your checkout experience.',
  },
  {
    title: '6. Your Rights & Contact',
    body: `You may request correction or deletion of your agent account information at any time by contacting ${BRAND_INFO.supportEmail} or reaching out on WhatsApp (${BRAND_INFO.whatsappDisplay}).`,
  },
];

export default function PrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-slate-200 text-xs sm:text-sm font-bold text-[#071B3A] hover:bg-slate-50 whitespace-nowrap transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Link>
        <Link
          href="/terms"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1677FF] hover:text-[#145DA0] whitespace-nowrap transition-colors"
        >
          Terms of Service
        </Link>
      </div>

      <section className="rounded-[28px] bg-white/95 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-10 shadow-[0_12px_36px_rgba(7,27,58,0.06)] space-y-8">
        <div className="space-y-2 border-b border-slate-200/80 pb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#16A34A]/10 text-[#16A34A] text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            Data Protection
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
            Privacy Policy
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Effective Date: December 2026 &bull; {BRAND_INFO.name} ({BRAND_INFO.domain})
          </p>
        </div>

        <div className="space-y-6">
          {SECTIONS.map((section) => (
            <div key={section.title} className="space-y-1.5">
              <h2 className="text-base sm:text-lg font-bold text-[#071B3A]">{section.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{section.body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/80 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#071B3A] text-[#00D9FF] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <p className="text-xs sm:text-sm text-slate-700 font-medium">
              Questions about your privacy? Reach our 24/7 support team anytime.
            </p>
          </div>
          <Link
            href="/buy"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] text-white text-xs sm:text-sm font-bold whitespace-nowrap transition-colors"
          >
            Go to Store
          </Link>
        </div>
      </section>
    </div>
  );
}