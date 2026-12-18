import type { Metadata } from 'next';
import { MtnUp2uClient } from '@/components/MtnUp2uClient';

export const metadata: Metadata = {
  title: 'MTN Up2U Direct | Express DataGh (XpressDataGh.com)',
  description:
    'Instant MTN Up2U non-expiry data bundles with live delivery telemetry, line verification, Paystack/MoMo checkout, and downloadable receipts.',
};

export default function MtnUp2uPage() {
  return <MtnUp2uClient />;
}