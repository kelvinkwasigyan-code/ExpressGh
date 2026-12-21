export type NetworkId = 'YELLO' | 'TELECEL' | 'AIRTELTIGO' | 'OTHER';

export type ProductCategory =
  | 'non_expiry_data'
  | '90_day_data'
  | 'mashup'
  | 'bulk_sms'
  | 'airtime'
  | 'result_checker'
  | 'tv_subscription'
  | 'gift_card';

export type DeliveryState = 'PROCESSING' | 'ON HOLD' | 'DELIVERED' | 'REFUNDED';

export interface DataBundle {
  id: string;
  bundleCode: string;
  network: NetworkId;
  networkLabel: string;
  category: ProductCategory;
  volumeLabel: string;
  title: string;
  validity: string;
  retailPrice: number;
  agentPrice: number;
  promoPrice: number | null;
  requiresSmartcard?: boolean;
  image?: string;
}

export interface DataOrder {
  id: string;
  reference: string;
  customerName?: string;
  phone: string;
  network: NetworkId;
  bundleId: string;
  bundleTitle: string;
  volumeLabel: string;
  tier: 'retail' | 'agent';
  unitPrice: number;
  gatewayFee: number;
  totalPaid: number;
  method: 'wallet' | 'momo';
  status: DeliveryState;
  batchId: string;
  portalId: string;
  position: number;
  portal: string;
  createdAt: string;
}

export const BRAND_INFO = {
  name: 'Express DataGh',
  shortName: 'Xpress Data GH',
  domain: 'Xpressdatagh.com',
  whatsappDisplay: '0553579668',
  whatsappUrl: 'https://wa.me/233553579668',
  whatsappChannelUrl: 'https://whatsapp.com/channel/0029Vb8ecxEJ93wTqhDLCM1Q',
  supportEmail: 'support@xpressdatagh.com',
  hours: '24/7',
  paystackFeeRate: 0.0195,
};

export const PROMO_UNTIL = '2026-12-31T23:59:00Z';

export const CATEGORY_TABS: { key: 'ALL' | ProductCategory; label: string }[] = [
  { key: 'ALL', label: 'All Services' },
  { key: 'non_expiry_data', label: 'Non-Expiry Data' },
  { key: '90_day_data', label: '90 Day Validity' },
  { key: 'mashup', label: 'Mashup' },
  { key: 'airtime', label: 'Airtime Top-Up' },
  { key: 'bulk_sms', label: 'Bulk SMS' },
  { key: 'result_checker', label: 'WAEC / BECE' },
  { key: 'tv_subscription', label: 'TV (DStv/GOtv/StarTimes)' },
  { key: 'gift_card', label: 'Gift Cards & Apps' },
];

export const BUNDLES: DataBundle[] = [
  // MTN Non-Expiry
  { id: 'mtn-1gb', bundleCode: 'MTN-1GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '1GB', title: 'MTN 1GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 6.0, agentPrice: 5.2, promoPrice: 4.8 },
  { id: 'mtn-2gb', bundleCode: 'MTN-2GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '2GB', title: 'MTN 2GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 11.5, agentPrice: 10.2, promoPrice: 9.5 },
  { id: 'mtn-3gb', bundleCode: 'MTN-3GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '3GB', title: 'MTN 3GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 16.5, agentPrice: 14.8, promoPrice: 14.0 },
  { id: 'mtn-4gb', bundleCode: 'MTN-4GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '4GB', title: 'MTN 4GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 21.5, agentPrice: 19.5, promoPrice: 18.5 },
  { id: 'mtn-5gb', bundleCode: 'MTN-5GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '5GB', title: 'MTN 5GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 26.5, agentPrice: 24.0, promoPrice: 23.0 },
  { id: 'mtn-6gb', bundleCode: 'MTN-6GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '6GB', title: 'MTN 6GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 31.5, agentPrice: 28.5, promoPrice: 27.5 },
  { id: 'mtn-8gb', bundleCode: 'MTN-8GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '8GB', title: 'MTN 8GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 40.5, agentPrice: 37.0, promoPrice: 36.0 },
  { id: 'mtn-10gb', bundleCode: 'MTN-10GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '10GB', title: 'MTN 10GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 49.0, agentPrice: 45.0, promoPrice: 44.0 },
  { id: 'mtn-15gb', bundleCode: 'MTN-15GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '15GB', title: 'MTN 15GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 72.0, agentPrice: 66.0, promoPrice: 64.0 },
  { id: 'mtn-20gb', bundleCode: 'MTN-20GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '20GB', title: 'MTN 20GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 94.0, agentPrice: 87.0, promoPrice: 85.0 },
  { id: 'mtn-25gb', bundleCode: 'MTN-25GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '25GB', title: 'MTN 25GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 116.0, agentPrice: 108.0, promoPrice: 105.0 },
  { id: 'mtn-30gb', bundleCode: 'MTN-30GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '30GB', title: 'MTN 30GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 138.0, agentPrice: 129.0, promoPrice: 125.0 },
  { id: 'mtn-40gb', bundleCode: 'MTN-40GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '40GB', title: 'MTN 40GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 180.0, agentPrice: 169.0, promoPrice: 165.0 },
  { id: 'mtn-50gb', bundleCode: 'MTN-50GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '50GB', title: 'MTN 50GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 220.0, agentPrice: 208.0, promoPrice: 204.0 },
  { id: 'mtn-100gb', bundleCode: 'MTN-100GB', network: 'YELLO', networkLabel: 'MTN', category: 'non_expiry_data', volumeLabel: '100GB', title: 'MTN 100GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 425.0, agentPrice: 405.0, promoPrice: 398.0 },

  // Telecel Non-Expiry
  { id: 'tel-1gb', bundleCode: 'TEL-1GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '1GB', title: 'Telecel 1GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 5.5, agentPrice: 4.8, promoPrice: 4.5 },
  { id: 'tel-2gb', bundleCode: 'TEL-2GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '2GB', title: 'Telecel 2GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 10.5, agentPrice: 9.2, promoPrice: 8.8 },
  { id: 'tel-3gb', bundleCode: 'TEL-3GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '3GB', title: 'Telecel 3GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 15.0, agentPrice: 13.5, promoPrice: 13.0 },
  { id: 'tel-5gb', bundleCode: 'TEL-5GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '5GB', title: 'Telecel 5GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 24.0, agentPrice: 21.5, promoPrice: 20.5 },
  { id: 'tel-10gb', bundleCode: 'TEL-10GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '10GB', title: 'Telecel 10GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 44.0, agentPrice: 40.0, promoPrice: 39.0 },
  { id: 'tel-15gb', bundleCode: 'TEL-15GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '15GB', title: 'Telecel 15GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 65.0, agentPrice: 59.0, promoPrice: 57.5 },
  { id: 'tel-20gb', bundleCode: 'TEL-20GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '20GB', title: 'Telecel 20GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 85.0, agentPrice: 78.0, promoPrice: 76.0 },
  { id: 'tel-30gb', bundleCode: 'TEL-30GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '30GB', title: 'Telecel 30GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 125.0, agentPrice: 115.0, promoPrice: 112.0 },
  { id: 'tel-50gb', bundleCode: 'TEL-50GB', network: 'TELECEL', networkLabel: 'Telecel', category: 'non_expiry_data', volumeLabel: '50GB', title: 'Telecel 50GB Non-Expiry', validity: 'Non-Expiry', retailPrice: 205.0, agentPrice: 192.0, promoPrice: 188.0 },

  // AirtelTigo Non-Expiry
  { id: 'at-1gb', bundleCode: 'AT-1GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '1GB', title: 'AirtelTigo 1GB BigTime', validity: 'Non-Expiry', retailPrice: 5.2, agentPrice: 4.5, promoPrice: 4.2 },
  { id: 'at-2gb', bundleCode: 'AT-2GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '2GB', title: 'AirtelTigo 2GB BigTime', validity: 'Non-Expiry', retailPrice: 10.0, agentPrice: 8.8, promoPrice: 8.5 },
  { id: 'at-3gb', bundleCode: 'AT-3GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '3GB', title: 'AirtelTigo 3GB BigTime', validity: 'Non-Expiry', retailPrice: 14.0, agentPrice: 12.5, promoPrice: 12.0 },
  { id: 'at-5gb', bundleCode: 'AT-5GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '5GB', title: 'AirtelTigo 5GB BigTime', validity: 'Non-Expiry', retailPrice: 22.0, agentPrice: 19.5, promoPrice: 19.0 },
  { id: 'at-10gb', bundleCode: 'AT-10GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '10GB', title: 'AirtelTigo 10GB BigTime', validity: 'Non-Expiry', retailPrice: 41.0, agentPrice: 37.0, promoPrice: 36.0 },
  { id: 'at-15gb', bundleCode: 'AT-15GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '15GB', title: 'AirtelTigo 15GB BigTime', validity: 'Non-Expiry', retailPrice: 60.0, agentPrice: 54.0, promoPrice: 52.5 },
  { id: 'at-20gb', bundleCode: 'AT-20GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '20GB', title: 'AirtelTigo 20GB BigTime', validity: 'Non-Expiry', retailPrice: 79.0, agentPrice: 72.0, promoPrice: 70.0 },
  { id: 'at-30gb', bundleCode: 'AT-30GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '30GB', title: 'AirtelTigo 30GB BigTime', validity: 'Non-Expiry', retailPrice: 118.0, agentPrice: 108.0, promoPrice: 105.0 },
  { id: 'at-50gb', bundleCode: 'AT-50GB', network: 'AIRTELTIGO', networkLabel: 'AirtelTigo', category: 'non_expiry_data', volumeLabel: '50GB', title: 'AirtelTigo 50GB BigTime', validity: 'Non-Expiry', retailPrice: 195.0, agentPrice: 182.0, promoPrice: 178.0 },

  // 90 Day Validity
  { id: 'mtn-90d-15gb', bundleCode: 'MTN-90D-15GB', network: 'YELLO', networkLabel: 'MTN', category: '90_day_data', volumeLabel: '15GB', title: 'MTN 15GB (90-Day)', validity: '90 Days', retailPrice: 68.0, agentPrice: 62.0, promoPrice: null },
  { id: 'tel-90d-25gb', bundleCode: 'TEL-90D-25GB', network: 'TELECEL', networkLabel: 'Telecel', category: '90_day_data', volumeLabel: '25GB', title: 'Telecel 25GB (90-Day)', validity: '90 Days', retailPrice: 98.0, agentPrice: 90.0, promoPrice: null },

  // Mashup
  { id: 'mashup-mtn-1', bundleCode: 'MTN-MASHUP-1', network: 'YELLO', networkLabel: 'MTN', category: 'mashup', volumeLabel: 'Mashup', title: 'MTN Mashup Data + Voice', validity: '30 Days', retailPrice: 15.0, agentPrice: 13.5, promoPrice: null },

  // Airtime & Bulk SMS
  { id: 'airtime-10', bundleCode: 'AIRTIME-10', network: 'OTHER', networkLabel: 'All Networks', category: 'airtime', volumeLabel: 'GHS 10', title: 'Instant Airtime Top-Up', validity: 'Instant', retailPrice: 10.0, agentPrice: 9.6, promoPrice: null },
  { id: 'bulksms-500', bundleCode: 'BULKSMS-500', network: 'OTHER', networkLabel: 'Bulk SMS', category: 'bulk_sms', volumeLabel: '500 SMS', title: 'Agent SMS to Customers (500)', validity: 'No Expiry', retailPrice: 35.0, agentPrice: 28.0, promoPrice: null },

  // WAEC / BECE, TV & Gift Cards
  { id: 'waec-checker', bundleCode: 'WAEC', network: 'OTHER', networkLabel: 'WAEC / BECE', category: 'result_checker', volumeLabel: '1 PIN', title: 'WAEC / BECE Result Checker', validity: 'Instant PIN', retailPrice: 20.0, agentPrice: 17.5, promoPrice: null },
  { id: 'dstv-compact', bundleCode: 'DSTV-COMPACT', network: 'OTHER', networkLabel: 'DStv', category: 'tv_subscription', volumeLabel: '1 Month', title: 'DStv Compact Monthly', validity: '30 Days', retailPrice: 275.0, agentPrice: 268.0, promoPrice: null, requiresSmartcard: true, image: '/dstv.png' },
  { id: 'gotv-jolli', bundleCode: 'GOTV-JOLLI', network: 'OTHER', networkLabel: 'GOtv', category: 'tv_subscription', volumeLabel: '1 Month', title: 'GOtv Jolli Monthly', validity: '30 Days', retailPrice: 115.0, agentPrice: 110.0, promoPrice: null, requiresSmartcard: true, image: '/gotv.jpg' },
  { id: 'startimes-smart', bundleCode: 'STARTIMES-SMART', network: 'OTHER', networkLabel: 'StarTimes', category: 'tv_subscription', volumeLabel: '1 Month', title: 'StarTimes Smart Monthly', validity: '30 Days', retailPrice: 85.0, agentPrice: 80.0, promoPrice: null, requiresSmartcard: true, image: '/startimes.jpg' },
  { id: 'giftcard-25', bundleCode: 'GIFTCARD-10', network: 'OTHER', networkLabel: 'Digital Apps', category: 'gift_card', volumeLabel: '$10 Code', title: 'App Store / Gift Card', validity: 'Instant', retailPrice: 165.0, agentPrice: 158.0, promoPrice: null },
];

const MTN_PREFIXES = ['024', '054', '055', '059', '053'];
const TELECEL_PREFIXES = ['020', '050'];
const AIRTELTIGO_PREFIXES = ['027', '057', '026', '056'];

export function normalizeGhanaPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('233') && digits.length === 12) {
    return '0' + digits.slice(3);
  }
  if (digits.length === 9 && !digits.startsWith('0')) {
    return '0' + digits;
  }
  return digits.slice(0, 10);
}

export function isValidGhanaPhone(input: string): boolean {
  return /^0\d{9}$/.test(normalizeGhanaPhone(input));
}

export function detectNetworkFromPhone(input: string): NetworkId | null {
  const normalized = normalizeGhanaPhone(input);
  if (normalized.length < 3) return null;
  const prefix = normalized.slice(0, 3);
  if (MTN_PREFIXES.includes(prefix)) return 'YELLO';
  if (TELECEL_PREFIXES.includes(prefix)) return 'TELECEL';
  if (AIRTELTIGO_PREFIXES.includes(prefix)) return 'AIRTELTIGO';
  return null;
}

export function formatGHS(amount: number): string {
  return `GHS ${Number(amount || 0).toFixed(2)}`;
}

/**
 * Customer pays the Paystack / MoMo transaction fee at checkout.
 */
export function calculateCustomerFeeCheckout(baseAmount: number, feeRate = BRAND_INFO.paystackFeeRate) {
  const safeBase = Math.max(0, Number(baseAmount) || 0);
  if (safeBase === 0) return { unitPrice: 0, gatewayFee: 0, totalPaid: 0 };
  const totalPaid = Math.ceil((safeBase / (1 - feeRate)) * 100) / 100;
  const gatewayFee = Number((totalPaid - safeBase).toFixed(2));
  return {
    unitPrice: Number(safeBase.toFixed(2)),
    gatewayFee,
    totalPaid: Number(totalPaid.toFixed(2)),
  };
}

export function generateReceiptHtml(order: DataOrder): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Express DataGh Receipt - ${order.reference}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #F3F6FA; color: #071B3A; padding: 24px; }
    .card { max-width: 520px; margin: 0 auto; background: #FFFFFF; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden; }
    .head { background: #071B3A; color: #FFFFFF; padding: 20px 24px; }
    .head h1 { margin: 0; font-size: 20px; }
    .head p { margin: 4px 0 0; font-size: 12px; color: #00D9FF; }
    .body { padding: 24px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #F1F5F9; font-size: 14px; }
    .row strong { font-variant-numeric: tabular-nums; }
    .status { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; background: #DCFCE7; color: #166534; }
    .foot { padding: 16px 24px; background: #F8FAFC; font-size: 12px; color: #475569; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="head">
      <h1>Express DataGh (XpressDataGh.com)</h1>
      <p>Official Automated Order Receipt</p>
    </div>
    <div class="body">
      <div class="row"><span>Order Reference</span><strong>${order.reference}</strong></div>
      ${order.customerName ? `<div class="row"><span>Customer Name</span><strong>${order.customerName}</strong></div>` : ''}
      <div class="row"><span>Delivery State</span><span class="status">${order.status}</span></div>
      <div class="row"><span>Recipient</span><strong>${order.phone}</strong></div>
      <div class="row"><span>Product</span><strong>${order.bundleTitle}</strong></div>
      <div class="row"><span>Pricing Tier</span><strong style="text-transform:uppercase">${order.tier}</strong></div>
      <div class="row"><span>Payment Method</span><strong style="text-transform:uppercase">${order.method}</strong></div>
      <div class="row"><span>Bundle Price</span><strong>${formatGHS(order.unitPrice)}</strong></div>
      <div class="row"><span>Gateway Fee (Customer Paid)</span><strong>${formatGHS(order.gatewayFee)}</strong></div>
      <div class="row"><span>Total Paid</span><strong>${formatGHS(order.totalPaid)}</strong></div>
      <div class="row"><span>Batch / Portal</span><strong>${order.batchId} / ${order.portalId}</strong></div>
      <div class="row"><span>Date</span><strong>${new Date(order.createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Accra' })} GMT</strong></div>
    </div>
    <div class="foot">
      24/7 Support: WhatsApp ${BRAND_INFO.whatsappDisplay} &bull; ${BRAND_INFO.supportEmail}
    </div>
  </div>
</body>
</html>`;
}

const globalForStore = globalThis as unknown as {
  __expressDataOrders?: DataOrder[];
  __expressDataWallet?: number;
};

if (!globalForStore.__expressDataOrders) {
  globalForStore.__expressDataOrders = [
    {
      id: 'ord-seed-1',
      reference: 'XDG-20261218-4812',
      phone: '0241234567',
      network: 'YELLO',
      bundleId: 'mtn-5gb',
      bundleTitle: 'MTN 5GB Non-Expiry',
      volumeLabel: '5GB',
      tier: 'retail',
      unitPrice: 23.0,
      gatewayFee: 0.46,
      totalPaid: 23.46,
      method: 'momo',
      status: 'DELIVERED',
      batchId: 'B-9041',
      portalId: 'PT-221',
      position: 0,
      portal: 'Group Share API',
      createdAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    },
    {
      id: 'ord-seed-2',
      reference: 'XDG-20261218-7731',
      phone: '0549876543',
      network: 'YELLO',
      bundleId: 'mtn-10gb',
      bundleTitle: 'MTN 10GB Non-Expiry',
      volumeLabel: '10GB',
      tier: 'agent',
      unitPrice: 44.0,
      gatewayFee: 0,
      totalPaid: 44.0,
      method: 'wallet',
      status: 'PROCESSING',
      batchId: 'B-9045',
      portalId: 'PT-229',
      position: 2,
      portal: 'Group Share API',
      createdAt: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
    },
  ];
}

if (typeof globalForStore.__expressDataWallet !== 'number') {
  globalForStore.__expressDataWallet = 0.0;
}

export function getWalletBalance(): number {
  return globalForStore.__expressDataWallet ?? 0.0;
}

export function createDataOrder(params: {
  customerName?: string;
  phone: string;
  bundleId: string;
  method: 'wallet' | 'momo';
  tier?: 'retail' | 'agent';
  useStockApiWallet?: boolean;
}): { order?: DataOrder; error?: string; walletBalance: number } {
  const bundle = BUNDLES.find((b) => b.id === params.bundleId);
  if (!bundle) {
    return { error: 'Selected product was not found.', walletBalance: getWalletBalance() };
  }

  const normalized = normalizeGhanaPhone(params.phone);
  if (!isValidGhanaPhone(normalized)) {
    return {
      error: 'Please enter a valid 10-digit Ghanaian mobile number (e.g. 0241234567).',
      walletBalance: getWalletBalance(),
    };
  }

  const tier = params.tier === 'agent' ? 'agent' : 'retail';
  const basePrice =
    tier === 'agent'
      ? Math.min(bundle.agentPrice, bundle.promoPrice ?? bundle.agentPrice)
      : (bundle.promoPrice ?? bundle.retailPrice);

  let gatewayFee = 0;
  let totalPaid = basePrice;

  if (params.method === 'momo') {
    const breakdown = calculateCustomerFeeCheckout(basePrice);
    gatewayFee = breakdown.gatewayFee;
    totalPaid = breakdown.totalPaid;
  } else if (params.useStockApiWallet) {
    // Agents can sell directly from the platform's Stock API Wallet deposit without self-depositing
    gatewayFee = 0;
    totalPaid = basePrice;
  } else {
    const balance = getWalletBalance();
    if (balance < basePrice) {
      return {
        error: `Insufficient stock wallet balance (${formatGHS(balance)}). Pay with Mobile Money / Paystack or contact admin to top up Stock API Wallet.`,
        walletBalance: balance,
      };
    }
    globalForStore.__expressDataWallet = Number((balance - basePrice).toFixed(2));
  }

  const rand = Math.floor(1000 + Math.random() * 9000);
  const now = new Date();
  const ymd = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}${String(now.getUTCDate()).padStart(2, '0')}`;
  const order: DataOrder = {
    id: `ord-${Date.now()}-${rand}`,
    reference: `XDG-${ymd}-${rand}`,
    customerName: params.customerName?.trim() || undefined,
    phone: normalized,
    network: bundle.network,
    bundleId: bundle.id,
    bundleTitle: bundle.title,
    volumeLabel: bundle.volumeLabel,
    tier,
    unitPrice: basePrice,
    gatewayFee,
    totalPaid,
    method: params.method,
    status: 'PROCESSING',
    batchId: `B-${Math.floor(9000 + Math.random() * 999)}`,
    portalId: `PT-${Math.floor(200 + Math.random() * 799)}`,
    position: Math.floor(1 + Math.random() * 3),
    portal: 'Group Share API',
    createdAt: now.toISOString(),
  };

  globalForStore.__expressDataOrders!.unshift(order);
  return { order, walletBalance: getWalletBalance() };
}

export function findOrders(params: { phone?: string; reference?: string }): DataOrder[] {
  const orders = globalForStore.__expressDataOrders || [];
  if (params.reference) {
    const ref = params.reference.trim().toUpperCase();
    return orders.filter((o) => o.reference.toUpperCase() === ref);
  }
  if (params.phone) {
    const normalized = normalizeGhanaPhone(params.phone);
    return orders.filter((o) => o.phone === normalized);
  }
  return [];
}

export function getRecentOrders(limit = 30): DataOrder[] {
  const orders = globalForStore.__expressDataOrders || [];
  return orders.slice(0, limit);
}

export function requestOrderRefund(reference: string): { order?: DataOrder; error?: string } {
  const orders = globalForStore.__expressDataOrders || [];
  const target = orders.find((o) => o.reference.toUpperCase() === reference.trim().toUpperCase());
  if (!target) return { error: 'Order not found.' };
  if (target.status === 'DELIVERED') return { error: 'Delivered orders cannot be refunded.' };
  if (target.status === 'REFUNDED') return { error: 'This order has already been refunded.' };
  target.status = 'REFUNDED';
  return { order: target };
}