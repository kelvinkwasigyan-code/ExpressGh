import type { Metadata, Viewport } from 'next';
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
import { SiteFooter } from '@/components/SiteFooter';
import { ChannelJoinBanner } from '@/components/ChannelJoinBanner';
import { SplashScreen } from '@/components/SplashScreen';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://xpressdatagh.com'),
  title: 'Express DataGh (XpressDataGh.com) | Instant Data Bundles & Digital Services',
  description:
    'Buy MTN, Telecel, and AirtelTigo non-expiry & 90-day data bundles, Mashup, Bulk SMS, Airtime, WAEC/BECE checkers, and TV subscriptions 24/7 in Ghana.',
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: '/logo.png',
    shortcut: '/logo.png',
    apple: '/logo.png',
  },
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
        <SplashScreen />
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <ChannelJoinBanner />
      </body>
    </html>
  );
}