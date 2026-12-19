import crypto from 'crypto';

const DEFAULT_BASE_URL = 'https://bundleserver.com/api/v1';

export function isBundleServerConfigured(): boolean {
  const key = process.env.BUNDLE_SERVER_API_KEY?.trim();
  return Boolean(key && !key.includes('xxxxxxxx'));
}

function getBaseUrl(): string {
  return (process.env.BUNDLE_SERVER_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function getHeaders(): Record<string, string> {
  const key = process.env.BUNDLE_SERVER_API_KEY?.trim() || '';
  return {
    Authorization: `Bearer ${key}`,
    'x-api-key': key,
    'Content-Type': 'application/json',
  };
}

export async function bsFetchWalletBalance() {
  const res = await fetch(`${getBaseUrl()}/wallet`, {
    headers: getHeaders(),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  const rawBalance = data?.data?.balance ?? data?.balance ?? null;
  const parsedBalance =
    typeof rawBalance === 'number'
      ? rawBalance
      : typeof rawBalance === 'string' && rawBalance.trim() !== ''
        ? Number(rawBalance)
        : null;

  return {
    ok: res.ok,
    balance: Number.isFinite(parsedBalance) ? parsedBalance : null,
    data,
  };
}

export async function bsFetchBundles() {
  const res = await fetch(`${getBaseUrl()}/bundles`, {
    headers: getHeaders(),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || `Bundle Server error (${res.status})`);
  }
  return data;
}

export async function bsVerifyNumber(phoneNumber: string, network: 'MTN' | 'Telecel' | 'AirtelTigo') {
  const res = await fetch(`${getBaseUrl()}/verify`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({
      phone_number: phoneNumber,
      network,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function bsPlaceDataOrder(params: {
  network: 'YELLO' | 'TELECEL' | 'AIRTELTIGO';
  bundleCode: string;
  recipientPhone: string;
  reference: string;
}) {
  const res = await fetch(`${getBaseUrl()}/orders`, {
    method: 'POST',
    headers: {
      ...getHeaders(),
      'Idempotency-Key': params.reference,
    },
    body: JSON.stringify({
      network: params.network,
      bundle_code: params.bundleCode,
      recipient_phone: params.recipientPhone,
      reference: params.reference,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function bsPlaceCheckerOrder(params: {
  checkerType: 'WAEC' | 'BECE';
  recipientPhone: string;
  reference: string;
}) {
  const res = await fetch(`${getBaseUrl()}/checkers/orders`, {
    method: 'POST',
    headers: {
      ...getHeaders(),
      'Idempotency-Key': params.reference,
    },
    body: JSON.stringify({
      checker_type: params.checkerType,
      recipient_phone: params.recipientPhone,
      reference: params.reference,
    }),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export async function bsPollOrderStatus(reference: string) {
  const res = await fetch(`${getBaseUrl()}/orders/${encodeURIComponent(reference)}`, {
    headers: getHeaders(),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export function verifyBundleServerWebhookSignature(
  rawBody: string,
  signatureHeader: string | null
): boolean {
  const secret = process.env.BUNDLE_SERVER_WEBHOOK_SECRET?.trim();
  if (!secret || !signatureHeader) return false;

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const provided = signatureHeader.replace(/^sha256=/i, '').trim();

  if (expected.length !== provided.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
}