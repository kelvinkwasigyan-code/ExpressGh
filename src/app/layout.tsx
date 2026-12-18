import type { Metadata } from 'next';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import './globals.css';
import { SiteHeader } from '@/components/SiteHeader';
import { BRAND_INFO } from '@/lib/store';
import { MessageCircle } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Express DataGh (XpressDataGh.com) | Instant Data Bundles & Digital Services',
  description:
    'Buy MTN, Telecel, and AirtelTigo non-expiry & 90-day data bundles, Mashup, Bulk SMS, Airtime, WAEC/BECE checkers, and TV subscriptions 24/7 in Ghana.',
  openGraph: {
    title: 'XpressDataGH | Automated Telecom & Digital Store',
    description:
      'Instant guest checkout & discounted Agent rates with Paystack, MTN MoMo, and automated receipt download.',
    images: ['/logo.jpg'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-svh flex flex-col bg-[#F3F6FA] text-[#071B3A] overflow-x-hidden">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="bg-[#071B3A] text-white border-t border-[#145DA0]/30 py-8 text-xs font-medium">
          <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-center sm:text-left space-y-1">
              <p className="font-bold text-sm text-white">
                {BRAND_INFO.name} <span className="text-[#00D9FF] font-semibold">({BRAND_INFO.domain})</span>
              </p>
              <p className="text-slate-300">
                24/7 Automated Delivery &bull; Paystack &amp; MTN Mobile Money (MoMo)
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-slate-300">
              <span>{BRAND_INFO.supportEmail}</span>
              <a
                href={BRAND_INFO.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#16A34A] hover:bg-green-700 text-white font-semibold whitespace-nowrap transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp {BRAND_INFO.whatsappDisplay}
              </a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}