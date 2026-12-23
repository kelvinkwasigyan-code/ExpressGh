import { BRAND_INFO, formatGHS, type DataOrder } from '@/lib/store';

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY?.trim();
  return Boolean(key && !key.includes('xxxxxxxx'));
}

function getFromEmail(): string {
  return process.env.RESEND_FROM_EMAIL?.trim() || `${BRAND_INFO.name} <onboarding@resend.dev>`;
}

function getAdminEmail(): string {
  return process.env.ADMIN_ALERT_EMAIL?.trim() || BRAND_INFO.supportEmail;
}

export async function sendResendEmail(params: {
  to: string | string[];
  subject: string;
  html: string;
  allowSandboxFallback?: boolean;
}): Promise<{ ok: boolean; id?: string; actualRecipient?: string; error?: string }> {
  if (!isResendConfigured()) {
    return { ok: false, error: 'RESEND_API_KEY is not configured.' };
  }

  const apiKey = process.env.RESEND_API_KEY!.trim();
  const recipients = Array.isArray(params.to) ? params.to : [params.to];

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: getFromEmail(),
        to: recipients,
        subject: params.subject,
        html: params.html,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = String(data?.message || '');
      const sandboxMatch = msg.match(/own email address \(([^@\s)]+@[^@\s)]+)\)/i);
      const fallbackOwner = sandboxMatch?.[1]?.trim();

      // When Resend is still in onboarding@resend.dev sandbox mode, automatically deliver admin alerts to the verified Resend owner email!
      if (
        fallbackOwner &&
        params.allowSandboxFallback !== false &&
        !recipients.every((r) => r.trim().toLowerCase() === fallbackOwner.toLowerCase())
      ) {
        const retryRes = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: getFromEmail(),
            to: [fallbackOwner],
            subject: params.subject,
            html: params.html,
          }),
        });
        const retryData = await retryRes.json().catch(() => ({}));
        if (retryRes.ok) {
          return { ok: true, id: retryData?.id, actualRecipient: fallbackOwner };
        }
      }

      return { ok: false, error: msg || `Resend error (${res.status})` };
    }
    return { ok: true, id: data?.id, actualRecipient: recipients.join(', ') };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Resend request failed' };
  }
}

export async function sendAdminOrderAlert(order: DataOrder) {
  if (!isResendConfigured()) return;

  const subject = `[${order.status}] New Order ${order.reference} — ${order.volumeLabel} (${formatGHS(order.totalPaid)})`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
      <h2 style="margin:0 0 8px;color:#071b3a;">New ${order.tier === 'agent' ? 'Agent' : 'Retail'} Order</h2>
      <p style="margin:0 0 16px;font-size:13px;color:#475569;">Reference: <strong>${order.reference}</strong></p>
      <table style="width:100%;font-size:13px;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;">
        <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Customer</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${order.customerName || 'Guest'} (${order.phone})</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Bundle</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${order.bundleTitle} (${order.volumeLabel})</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Total Paid</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${formatGHS(order.totalPaid)}</td></tr>
        <tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Payment</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;">${order.method === 'wallet' ? 'Stock API Wallet' : 'Paystack / MoMo'}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748b;">Status</td><td style="padding:8px 12px;font-weight:700;">${order.status}</td></tr>
      </table>
    </div>
  `;

  await sendResendEmail({ to: getAdminEmail(), subject, html });
}

export async function sendCustomerOrderReceiptEmail(order: DataOrder, customerEmail: string) {
  if (!isResendConfigured() || !customerEmail.trim()) return;

  const subject = `Your ${BRAND_INFO.name} Order ${order.reference} (${order.volumeLabel})`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
      <h2 style="margin:0 0 8px;color:#1677ff;">Order Confirmed</h2>
      <p style="margin:0 0 14px;font-size:14px;">Hi ${order.customerName || 'Customer'}, your order <strong>${order.reference}</strong> for <strong>${order.volumeLabel}</strong> to <strong>${order.phone}</strong> is currently <strong>${order.status}</strong>.</p>
      <p style="margin:0 0 14px;font-size:13px;color:#475569;">Total Paid: <strong>${formatGHS(order.totalPaid)}</strong></p>
      <p style="margin:0;font-size:12px;color:#64748b;">Need help? WhatsApp ${BRAND_INFO.whatsappDisplay} or reply to ${BRAND_INFO.supportEmail}.</p>
    </div>
  `;

  await sendResendEmail({ to: customerEmail.trim(), subject, html });
}

export async function sendAdminWebhookStatusAlert(params: {
  reference: string;
  event: string;
  status: string;
}) {
  if (!isResendConfigured()) return;

  const subject = `[${params.status}] Order ${params.reference} (${params.event})`;
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
      <h2 style="margin:0 0 8px;">Bundle Server Webhook Update</h2>
      <p style="font-size:14px;">Order <strong>${params.reference}</strong> updated to <strong>${params.status}</strong> via event <code>${params.event}</code>.</p>
    </div>
  `;

  await sendResendEmail({ to: getAdminEmail(), subject, html });
}