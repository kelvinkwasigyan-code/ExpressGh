import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export const metadata: Metadata = {
  title: 'Terms of Service | XpressDataGH',
  description:
    'Terms of Service for purchasing MTN, Telecel, AirtelTigo data bundles, Bulk SMS, WAEC/BECE checkers, and digital services on XpressDataGH.',
  openGraph: {
    title: 'Terms of Service | XpressDataGH',
    description:
      'Review delivery timelines, refund rules, agent wallet terms, and service guidelines for XpressDataGH.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Terms of Service | XpressDataGH',
    description:
      'Review delivery timelines, refund rules, agent wallet terms, and service guidelines for XpressDataGH.',
  },
};

const SECTIONS = [
  {
    title: '1. Service Overview',
    body: `${BRAND_INFO.name} provides automated Ghanaian telecom data bundles (MTN, Telecel, AirtelTigo), airtime top-ups, Bulk SMS, WAEC/BECE result checkers, TV subscriptions, and digital gift cards for retail guests and registered agents.`,
  },
  {
    title: '2. Recipient Accuracy & Verification',
    body: 'You are responsible for entering the correct 10-digit Ghana recipient phone number before confirming payment. Once a bundle is dispatched to a valid number on the selected telecom network, it cannot be reversed or transferred to another SIM.',
  },
  {
    title: '3. Delivery Timelines & Network Delays',
    body: 'Orders are queued automatically 24/7. While most deliveries complete within minutes, telecom network congestion, carrier maintenance, SIM eligibility checks, or high-volume batch queues can occasionally cause delays. Orders in PROCESSING state remain active until fulfilled or automatically resolved.',
  },
  {
    title: '4. Pricing, Fees & Payments',
    body: 'Retail and Agent rates are displayed transparently before checkout. Mobile Money and Paystack card/wallet payments may carry a small payment gateway fee shown on the checkout sheet. Agent Wallet orders carry 0% gateway fee.',
  },
  {
    title: '5. Failed Orders & Automatic Refunds',
    body: 'If a recipient number is ineligible or the telecom fulfillment partner rejects an order, the transaction is marked as REFUNDED and funds are returned to your Agent Wallet or original payment channel according to Paystack/MoMo settlement timelines.',
  },
  {
    title: '6. Agent Accounts & Acceptable Use',
    body: 'Agent accounts are intended for legitimate resale and business operations. Abuse of automated endpoints, fraudulent chargebacks, or attempts to bypass verification checks may result in account suspension.',
  },
  {
    title: '7. Support & Contact',
    body: `Need help with an order? Contact ${BRAND_INFO.name} 24/7 via WhatsApp (${BRAND_INFO.whatsappDisplay}) or email ${BRAND_INFO.supportEmail} with your order reference.`,
  },
];

export default function TermsPage() {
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
          href="/privacy"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1677FF] hover:text-[#145DA0] whitespace-nowrap transition-colors"
        >
          Privacy Policy
        </Link>
      </div>

      <section className="rounded-[28px] bg-white/95 backdrop-blur-xl border border-slate-200/80 p-6 sm:p-10 shadow-[0_12px_36px_rgba(7,27,58,0.06)] space-y-8">
        <div className="space-y-2 border-b border-slate-200/80 pb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1677FF]/10 text-[#1677FF] text-xs font-bold">
            <FileText className="w-3.5 h-3.5" />
            Legal &amp; Service Guidelines
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#071B3A]">
            Terms of Service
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
              By placing an order on {BRAND_INFO.name}, you agree to these Terms of Service.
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