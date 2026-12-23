import { BRAND_INFO, formatGHS, type DataOrder } from '@/lib/store';
import { isResendConfigured, sendResendEmail } from '@/lib/resend';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export type LowBalanceAlertState = 'ok' | 'warning' | 'critical';

export interface NotificationConfig {
  lowBalanceAlertState: LowBalanceAlertState;
  warningThreshold: number;
  criticalThreshold: number;
  adminAlertEmail: string;
  lastKnownStockBalance: number | null;
}

function getDefaultAdminEmail(): string {
  return process.env.ADMIN_ALERT_EMAIL?.trim() || BRAND_INFO.supportEmail;
}

export function formatAccraTime(): string {
  try {
    return (
      new Date().toLocaleString('en-GB', {
        timeZone: 'Africa/Accra',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }) + ' GMT'
    );
  } catch {
    return new Date().toISOString();
  }
}

export function escapeTelegramHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function wrapAdminEmailCard(params: {
  badge: string;
  title: string;
  subtitle: string;
  accentColor: string;
  rowsHtml: string;
  footerNote?: string;
}): string {
  return `
    <div style="font-family:Inter,-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;max-width:560px;margin:0 auto;background:#f3f6fa;padding:20px;border-radius:20px;color:#071b3a;">
      <div style="background:linear-gradient(135deg,#071b3a 0%,#145da0 55%,#1677ff 100%);color:#ffffff;padding:22px 24px;border-radius:16px 16px 0 0;">
        <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.16);font-size:11px;font-weight:800;letter-spacing:0.04em;text-transform:uppercase;">
          ${params.badge}
        </div>
        <h2 style="margin:10px 0 4px;font-size:20px;font-weight:800;color:#ffffff;">${params.title}</h2>
        <p style="margin:0;font-size:13px;color:#bae6fd;">${params.subtitle}</p>
      </div>
      <div style="background:#ffffff;padding:20px 24px;border:1px solid #e2e8f0;border-top:3px solid ${params.accentColor};border-radius:0 0 16px 16px;">
        <table style="width:100%;font-size:13px;border-collapse:collapse;">
          ${params.rowsHtml}
        </table>
        ${
          params.footerNote
            ? `<div style="margin-top:16px;padding:12px 14px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12px;color:#334155;font-weight:600;">${params.footerNote}</div>`
            : ''
        }
        <p style="margin:16px 0 0;font-size:11px;color:#94a3b8;text-align:center;">
          ⚡ XpressDataGH Command Center &bull; ${formatAccraTime()}
        </p>
      </div>
    </div>
  `;
}

async function isTelegramAlertsEnabled(): Promise<boolean> {
  if (!isSupabaseAdminConfigured()) return true;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('platform_settings')
      .select('value')
      .eq('key', 'telegram_alerts')
      .single();
    if (!data?.value) return true;
    const val = data.value as { enabled?: boolean };
    return val.enabled !== false;
  } catch {
    return true;
  }
}

export async function getNotificationConfig(): Promise<NotificationConfig> {
  const fallback: NotificationConfig = {
    lowBalanceAlertState: 'ok',
    warningThreshold: 150,
    criticalThreshold: 50,
    adminAlertEmail: getDefaultAdminEmail(),
    lastKnownStockBalance: null,
  };

  if (!isSupabaseAdminConfigured()) return fallback;

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('notification_state')
      .select('*')
      .eq('id', 'default')
      .single();

    if (!data) return fallback;

    const rawState = String(data.low_balance_alert_state || 'ok');
    const state: LowBalanceAlertState =
      rawState === 'critical' || rawState === 'warning' ? rawState : 'ok';

    return {
      lowBalanceAlertState: state,
      warningThreshold: Number(data.warning_balance_threshold ?? 150),
      criticalThreshold: Number(data.critical_balance_threshold ?? 50),
      adminAlertEmail: String(data.admin_alert_email || '').trim() || getDefaultAdminEmail(),
      lastKnownStockBalance:
        data.last_known_stock_balance !== null && data.last_known_stock_balance !== undefined
          ? Number(data.last_known_stock_balance)
          : null,
    };
  } catch {
    return fallback;
  }
}

async function writeNotificationLog(params: {
  eventType: string;
  recipient: string;
  subject: string;
  status: 'sent' | 'failed' | 'skipped';
  errorMessage?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  if (!isSupabaseAdminConfigured()) return;
  try {
    const admin = createAdminClient();
    await admin.from('notification_logs').insert({
      event_type: params.eventType,
      recipient: params.recipient,
      subject: params.subject,
      status: params.status,
      error_message: params.errorMessage ?? null,
      metadata: params.metadata ?? {},
    });
  } catch (err) {
    console.error('notification_logs insert warning:', err);
  }
}

export async function sendTelegramAlert(
  htmlMessage: string,
  options?: { eventType?: string; metadata?: Record<string, unknown>; force?: boolean }
): Promise<{ ok: boolean; error?: string }> {
  try {
    const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (!token || !chatId) {
      console.warn('Telegram alert skipped: TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID is missing.');
      return { ok: false, error: 'TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID is not configured.' };
    }

    if (!options?.force) {
      const enabled = await isTelegramAlertsEnabled();
      if (!enabled) {
        return { ok: false, error: 'Telegram alerts are disabled in settings.' };
      }
    }

    const safeText =
      htmlMessage.length > 3900 ? `${htmlMessage.slice(0, 3900)}\n…` : htmlMessage;

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: safeText,
        parse_mode: 'HTML',
        link_preview_options: { is_disabled: true },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
    const eventType = options?.eventType || 'TELEGRAM_ALERT';
    const firstLine = safeText.split('\n')[0]?.replace(/<[^>]+>/g, '').slice(0, 120) || 'Telegram Alert';

    if (!res.ok || !data?.ok) {
      const errMsg = data?.description || `Telegram HTTP ${res.status}`;
      await writeNotificationLog({
        eventType,
        recipient: `telegram:${chatId}`,
        subject: firstLine,
        status: 'failed',
        errorMessage: errMsg,
        metadata: options?.metadata,
      });
      return { ok: false, error: errMsg };
    }

    await writeNotificationLog({
      eventType,
      recipient: `telegram:${chatId}`,
      subject: firstLine,
      status: 'sent',
      metadata: options?.metadata,
    });

    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Telegram request failed';
    console.warn('sendTelegramAlert non-blocking warning:', msg);
    return { ok: false, error: msg };
  }
}

export async function dispatchLoggedEmail(params: {
  eventType: string;
  to: string | string[];
  subject: string;
  html: string;
  metadata?: Record<string, unknown>;
  allowSandboxFallback?: boolean;
}): Promise<{ ok: boolean; error?: string }> {
  const recipientLabel = Array.isArray(params.to) ? params.to.join(', ') : params.to;

  if (!isResendConfigured()) {
    await writeNotificationLog({
      eventType: params.eventType,
      recipient: recipientLabel,
      subject: params.subject,
      status: 'skipped',
      errorMessage: 'RESEND_API_KEY is not configured.',
      metadata: params.metadata,
    });
    return { ok: false, error: 'RESEND_API_KEY is not configured.' };
  }

  try {
    const res = await sendResendEmail({
      to: params.to,
      subject: params.subject,
      html: params.html,
      allowSandboxFallback: params.allowSandboxFallback,
    });

    await writeNotificationLog({
      eventType: params.eventType,
      recipient: res.actualRecipient || recipientLabel,
      subject: params.subject,
      status: res.ok ? 'sent' : 'failed',
      errorMessage: res.ok ? null : res.error || 'Unknown Resend error',
      metadata: params.metadata,
    });

    return { ok: res.ok, error: res.error };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Notification dispatch failed';
    await writeNotificationLog({
      eventType: params.eventType,
      recipient: recipientLabel,
      subject: params.subject,
      status: 'failed',
      errorMessage: msg,
      metadata: params.metadata,
    });
    return { ok: false, error: msg };
  }
}

/**
 * 1. New Order Alerts (Storefront & Agent Store) + Stuck/Failed Alert + Optional Customer Receipt
 */
export async function notifyNewOrder(params: {
  order: DataOrder;
  agentName?: string;
  customerEmail?: string;
}): Promise<void> {
  try {
    const { order, agentName, customerEmail } = params;
    const cfg = await getNotificationConfig();
    const channelLabel =
      order.tier === 'agent'
        ? `Agent Store${agentName ? ` (${agentName})` : ''}`
        : 'Storefront';
    const channelIcon = order.tier === 'agent' ? '🏪' : '🛍️';
    const networkName =
      order.network === 'YELLO'
        ? 'MTN'
        : order.network === 'TELECEL'
        ? 'Telecel'
        : order.network === 'AIRTELTIGO'
        ? 'AirtelTigo'
        : order.network;
    const netEmoji =
      order.network === 'YELLO'
        ? '🟡'
        : order.network === 'TELECEL'
        ? '🔴'
        : order.network === 'AIRTELTIGO'
        ? '🔵'
        : '🌐';
    const statusEmoji =
      order.status === 'DELIVERED'
        ? '✅'
        : order.status === 'PROCESSING'
        ? '⏳'
        : '⚠️🛑';

    const isStuckOrFailed = order.status === 'ON HOLD' || order.status === 'REFUNDED';
    const subject = isStuckOrFailed
      ? `[Action Needed: ${order.status}] Order ${order.reference} — ${networkName} ${order.volumeLabel}`
      : `[New Order] ${networkName} ${order.volumeLabel} (${formatGHS(order.totalPaid)}) — ${order.phone}`;

    const rowsHtml = `
      <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Order Ref</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${order.reference}</td></tr>
      ${order.customerName ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Name</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${order.customerName}</td></tr>` : ''}
      <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Channel</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:600;text-align:right;">${channelLabel}</td></tr>
      <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Package</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${networkName} &bull; ${order.volumeLabel}</td></tr>
      <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Recipient</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${order.phone}</td></tr>
      <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Amount Paid</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#16a34a;text-align:right;">${formatGHS(order.totalPaid)}</td></tr>
      <tr><td style="padding:9px 0;color:#64748b;">Status</td><td style="padding:9px 0;font-weight:700;text-align:right;">${order.status}</td></tr>
    `;

    const html = wrapAdminEmailCard({
      badge: isStuckOrFailed ? 'Fulfillment Attention Needed' : 'New Order Alert',
      title: isStuckOrFailed
        ? `Order ${order.status}`
        : `New ${channelLabel} Order`,
      subtitle: `${order.bundleTitle} for ${order.phone}`,
      accentColor: isStuckOrFailed ? '#f59e0b' : '#16a34a',
      rowsHtml,
      footerNote: isStuckOrFailed
        ? 'This order is waiting in your Administrative Console for manual retry or stock top-up.'
        : 'Automated Bundle Server dispatch has been triggered.',
    });

    const tgHeader = isStuckOrFailed
      ? `<b>Order ${escapeTelegramHtml(order.status)} — Action Needed</b>`
      : `<b>New ${escapeTelegramHtml(channelLabel)} Order</b>`;

    const tgHtml = [
      tgHeader,
      order.customerName ? `Name: <b>${escapeTelegramHtml(order.customerName)}</b>` : null,
      `Package: ${escapeTelegramHtml(networkName)} ${escapeTelegramHtml(order.volumeLabel)} (${escapeTelegramHtml(order.bundleTitle)})`,
      `Recipient: <code>${escapeTelegramHtml(order.phone)}</code>`,
      `Amount Paid: <b>${escapeTelegramHtml(formatGHS(order.totalPaid))}</b>`,
      `Channel: ${escapeTelegramHtml(channelLabel)}`,
      `Ref: <code>${escapeTelegramHtml(order.reference)}</code>`,
      `Status: <b>${escapeTelegramHtml(order.status)}</b>`,
      `Time: ${escapeTelegramHtml(formatAccraTime())}`,
    ].filter(Boolean).join('\n');

    const meta = {
      reference: order.reference,
      channel: channelLabel,
      network: networkName,
      volume: order.volumeLabel,
      phone: order.phone,
      totalPaid: order.totalPaid,
      status: order.status,
    };

    const tasks: Promise<unknown>[] = [
      dispatchLoggedEmail({
        eventType: order.tier === 'agent' ? 'NEW_ORDER_AGENT' : 'NEW_ORDER_STOREFRONT',
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: meta,
      }),
      sendTelegramAlert(tgHtml, {
        eventType: order.tier === 'agent' ? 'TG_NEW_ORDER_AGENT' : 'TG_NEW_ORDER_STOREFRONT',
        metadata: meta,
      }),
    ];

    if (customerEmail && customerEmail.trim().includes('@')) {
      const custSubject = `Order Confirmed: ${networkName} ${order.volumeLabel} (${order.reference})`;
      const custHtml = wrapAdminEmailCard({
        badge: 'Order Confirmed',
        title: `Thank you, ${order.customerName || 'Valued Customer'}`,
        subtitle: `Your ${networkName} ${order.volumeLabel} bundle is being processed.`,
        accentColor: '#1677ff',
        rowsHtml,
        footerNote: `Need assistance? WhatsApp ${BRAND_INFO.whatsappDisplay} or reply to ${BRAND_INFO.supportEmail}.`,
      });
      tasks.push(
        dispatchLoggedEmail({
          eventType: 'CUSTOMER_ORDER_RECEIPT',
          to: customerEmail.trim(),
          subject: custSubject,
          html: custHtml,
          metadata: { reference: order.reference },
          allowSandboxFallback: false,
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    console.error('notifyNewOrder non-blocking error:', err);
  }
}

/**
 * 2. Stock Wallet Deposit Alerts (Auto-resets low_balance_alert_state to 'ok' when > warningThreshold)
 */
export async function notifyStockWalletDeposit(params: {
  amount: number;
  reference: string;
  newBalance: number;
}): Promise<void> {
  try {
    const cfg = await getNotificationConfig();
    const shouldResetOk = params.newBalance > cfg.warningThreshold;

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      const nextState: LowBalanceAlertState = shouldResetOk
        ? 'ok'
        : params.newBalance <= cfg.criticalThreshold
        ? 'critical'
        : 'warning';

      await admin.from('notification_state').upsert({
        id: 'default',
        low_balance_alert_state: nextState,
        low_balance_alert_updated_at: new Date().toISOString(),
        last_known_stock_balance: params.newBalance,
        updated_at: new Date().toISOString(),
      });
    }

    const subject = `[Stock Wallet Credited] +${formatGHS(params.amount)} — Balance: ${formatGHS(params.newBalance)}`;
    const html = wrapAdminEmailCard({
      badge: 'Stock Wallet Top-Up',
      title: `+${formatGHS(params.amount)} Credited`,
      subtitle: 'Your Bundle Server Stock API Wallet has been updated.',
      accentColor: '#16a34a',
      rowsHtml: `
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Deposit Amount</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#16a34a;text-align:right;">+${formatGHS(params.amount)}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Reference</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.reference}</td></tr>
        <tr><td style="padding:9px 0;color:#64748b;">Updated Stock Balance</td><td style="padding:9px 0;font-weight:700;color:#1677ff;text-align:right;">${formatGHS(params.newBalance)}</td></tr>
      `,
      footerNote: shouldResetOk
        ? 'Low-balance alert state has been reset to OK.'
        : 'Stock balance is still below your warning threshold.',
    });

    const tgHtml = [
      `<b>Stock Wallet Deposit Confirmed</b>`,
      `Amount: <b>+${escapeTelegramHtml(formatGHS(params.amount))}</b>`,
      `Balance: <b>${escapeTelegramHtml(formatGHS(params.newBalance))}</b>`,
      `Ref: <code>${escapeTelegramHtml(params.reference)}</code>`,
      `Alert Status: ${shouldResetOk ? 'OK (Reset)' : 'Below Warning Threshold'}`,
      `Time: ${escapeTelegramHtml(formatAccraTime())}`,
    ].join('\n');

    const meta = {
      amount: params.amount,
      reference: params.reference,
      newBalance: params.newBalance,
      resetToOk: shouldResetOk,
    };

    await Promise.allSettled([
      dispatchLoggedEmail({
        eventType: 'STOCK_WALLET_DEPOSIT',
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: meta,
      }),
      sendTelegramAlert(tgHtml, {
        eventType: 'TG_STOCK_WALLET_DEPOSIT',
        metadata: meta,
      }),
    ]);
  } catch (err) {
    console.error('notifyStockWalletDeposit non-blocking error:', err);
  }
}

/**
 * 3. Stock Wallet Low-Balance Alerts with Anti-Spam State Machine ('ok' -> 'warning' -> 'critical')
 */
export async function evaluateStockWalletBalance(
  currentBalance: number,
  options?: { detectDeposit?: boolean }
): Promise<void> {
  if (!Number.isFinite(currentBalance) || !isSupabaseAdminConfigured()) return;

  try {
    const cfg = await getNotificationConfig();
    const admin = createAdminClient();

    if (
      options?.detectDeposit &&
      cfg.lastKnownStockBalance !== null &&
      currentBalance - cfg.lastKnownStockBalance >= 5
    ) {
      const delta = Number((currentBalance - cfg.lastKnownStockBalance).toFixed(2));
      await notifyStockWalletDeposit({
        amount: delta,
        reference: `AUTO-TOPUP-${Date.now().toString().slice(-6)}`,
        newBalance: currentBalance,
      });
      return;
    }

    let nextState: LowBalanceAlertState = cfg.lowBalanceAlertState;
    let alertLevelToSend: 'warning' | 'critical' | null = null;

    if (currentBalance <= cfg.criticalThreshold && cfg.lowBalanceAlertState !== 'critical') {
      nextState = 'critical';
      alertLevelToSend = 'critical';
    } else if (
      currentBalance <= cfg.warningThreshold &&
      currentBalance > cfg.criticalThreshold &&
      cfg.lowBalanceAlertState === 'ok'
    ) {
      nextState = 'warning';
      alertLevelToSend = 'warning';
    } else if (currentBalance > cfg.warningThreshold && cfg.lowBalanceAlertState !== 'ok') {
      nextState = 'ok';
    }

    if (nextState !== cfg.lowBalanceAlertState || cfg.lastKnownStockBalance !== currentBalance) {
      await admin.from('notification_state').upsert({
        id: 'default',
        low_balance_alert_state: nextState,
        low_balance_alert_updated_at:
          nextState !== cfg.lowBalanceAlertState ? new Date().toISOString() : undefined,
        last_known_stock_balance: currentBalance,
        updated_at: new Date().toISOString(),
      });
    }

    if (alertLevelToSend === 'critical') {
      const subject = `[Critical Low Stock] Balance at ${formatGHS(currentBalance)}`;
      const html = wrapAdminEmailCard({
        badge: 'Critical Stock Alert',
        title: `Low Balance: ${formatGHS(currentBalance)}`,
        subtitle: `Stock wallet dropped below your critical limit (${formatGHS(cfg.criticalThreshold)}).`,
        accentColor: '#e11d48',
        rowsHtml: `
          <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Current Balance</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#e11d48;text-align:right;">${formatGHS(currentBalance)}</td></tr>
          <tr><td style="padding:9px 0;color:#64748b;">Critical Threshold</td><td style="padding:9px 0;font-weight:700;text-align:right;">${formatGHS(cfg.criticalThreshold)}</td></tr>
        `,
        footerNote: 'Top up your Bundle Server Stock Wallet promptly so new orders do not go ON HOLD.',
      });
      const tgHtml = [
        `<b>Critical Low Stock Balance</b>`,
        `Current Balance: <b>${escapeTelegramHtml(formatGHS(currentBalance))}</b>`,
        `Critical Limit: ${escapeTelegramHtml(formatGHS(cfg.criticalThreshold))}`,
        `Time: ${escapeTelegramHtml(formatAccraTime())}`,
        `Please top up Bundle Server to prevent orders from going on hold.`,
      ].join('\n');

      await Promise.allSettled([
        dispatchLoggedEmail({
          eventType: 'LOW_BALANCE_CRITICAL',
          to: cfg.adminAlertEmail,
          subject,
          html,
          metadata: { balance: currentBalance, threshold: cfg.criticalThreshold },
        }),
        sendTelegramAlert(tgHtml, {
          eventType: 'TG_LOW_BALANCE_CRITICAL',
          metadata: { balance: currentBalance, threshold: cfg.criticalThreshold },
        }),
      ]);
    } else if (alertLevelToSend === 'warning') {
      const subject = `[Low Stock Warning] Balance at ${formatGHS(currentBalance)}`;
      const html = wrapAdminEmailCard({
        badge: 'Low Stock Warning',
        title: `Balance Running Low (${formatGHS(currentBalance)})`,
        subtitle: `Balance crossed below your ${formatGHS(cfg.warningThreshold)} warning threshold.`,
        accentColor: '#f59e0b',
        rowsHtml: `
          <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Current Balance</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#d97706;text-align:right;">${formatGHS(currentBalance)}</td></tr>
          <tr><td style="padding:9px 0;color:#64748b;">Warning Threshold</td><td style="padding:9px 0;font-weight:700;text-align:right;">${formatGHS(cfg.warningThreshold)}</td></tr>
        `,
        footerNote: `No further warnings will be sent unless balance drops below ${formatGHS(cfg.criticalThreshold)}.`,
      });
      const tgHtml = [
        `<b>Low Stock Wallet Warning</b>`,
        `Current Balance: <b>${escapeTelegramHtml(formatGHS(currentBalance))}</b>`,
        `Warning Limit: ${escapeTelegramHtml(formatGHS(cfg.warningThreshold))}`,
        `Time: ${escapeTelegramHtml(formatAccraTime())}`,
      ].join('\n');

      await Promise.allSettled([
        dispatchLoggedEmail({
          eventType: 'LOW_BALANCE_WARNING',
          to: cfg.adminAlertEmail,
          subject,
          html,
          metadata: { balance: currentBalance, threshold: cfg.warningThreshold },
        }),
        sendTelegramAlert(tgHtml, {
          eventType: 'TG_LOW_BALANCE_WARNING',
          metadata: { balance: currentBalance, threshold: cfg.warningThreshold },
        }),
      ]);
    }
  } catch (err) {
    console.error('evaluateStockWalletBalance non-blocking error:', err);
  }
}

/**
 * 4. Webhook & Fulfillment Failure / Refund Alerts
 */
export async function notifyWebhookOrderUpdate(params: {
  reference: string;
  event: string;
  status: string;
  customerName?: string;
  phone?: string;
  bundleTitle?: string;
  volumeLabel?: string;
  network?: string;
  totalPaid?: number;
  tier?: string;
}): Promise<void> {
  try {
    const cfg = await getNotificationConfig();
    const isDelivered = params.status === 'DELIVERED';
    const subject = `[Order ${params.status}] ${params.bundleTitle || params.reference}${params.phone ? ` — ${params.phone}` : ''}`;
    const html = wrapAdminEmailCard({
      badge: 'Bundle Server Update',
      title: `Order ${params.reference} is ${params.status}`,
      subtitle: `${params.bundleTitle || 'Data Bundle'}${params.phone ? ` for ${params.phone}` : ''}`,
      accentColor: isDelivered ? '#16a34a' : '#e11d48',
      rowsHtml: `
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Order Ref</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.reference}</td></tr>
        ${params.customerName ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Name</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${params.customerName}</td></tr>` : ''}
        ${params.phone ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Recipient</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.phone}</td></tr>` : ''}
        ${params.bundleTitle ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Package</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${params.bundleTitle}${params.volumeLabel ? ` (${params.volumeLabel})` : ''}</td></tr>` : ''}
        ${typeof params.totalPaid === 'number' && params.totalPaid > 0 ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Amount Paid</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#16a34a;text-align:right;">${formatGHS(params.totalPaid)}</td></tr>` : ''}
        ${params.tier ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Channel</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:600;text-align:right;">${params.tier}</td></tr>` : ''}
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Status</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${params.status}</td></tr>
        <tr><td style="padding:9px 0;color:#64748b;">Event</td><td style="padding:9px 0;font-weight:600;text-align:right;font-family:monospace;">${params.event}</td></tr>
      `,
    });
    const tgHtml = [
      `<b>Order ${escapeTelegramHtml(params.status)}</b>`,
      params.customerName ? `Name: <b>${escapeTelegramHtml(params.customerName)}</b>` : null,
      params.bundleTitle ? `Package: ${escapeTelegramHtml(params.bundleTitle)}${params.volumeLabel ? ` (${escapeTelegramHtml(params.volumeLabel)})` : ''}` : null,
      params.phone ? `Recipient: <code>${escapeTelegramHtml(params.phone)}</code>` : null,
      typeof params.totalPaid === 'number' && params.totalPaid > 0 ? `Amount Paid: <b>${escapeTelegramHtml(formatGHS(params.totalPaid))}</b>` : null,
      params.tier ? `Channel: ${escapeTelegramHtml(params.tier)}` : null,
      `Ref: <code>${escapeTelegramHtml(params.reference)}</code>`,
      `Event: <code>${escapeTelegramHtml(params.event)}</code>`,
      `Time: ${escapeTelegramHtml(formatAccraTime())}`,
    ].filter(Boolean).join('\n');

    await Promise.allSettled([
      dispatchLoggedEmail({
        eventType: `WEBHOOK_${params.status.replace(/\s+/g, '_')}`,
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: params,
      }),
      sendTelegramAlert(tgHtml, {
        eventType: `TG_WEBHOOK_${params.status.replace(/\s+/g, '_')}`,
        metadata: params,
      }),
    ]);
  } catch (err) {
    console.error('notifyWebhookOrderUpdate non-blocking error:', err);
  }
}

export async function notifyOrderRefundOrFailure(params: {
  reference: string;
  phone?: string;
  bundleTitle?: string;
  amount?: number;
  status: string;
  reason?: string;
}): Promise<void> {
  try {
    const cfg = await getNotificationConfig();
    const subject = `[Order ${params.status}] ${params.reference}${params.amount ? ` (${formatGHS(params.amount)})` : ''}`;
    const html = wrapAdminEmailCard({
      badge: 'Order Update',
      title: `Order ${params.status}: ${params.reference}`,
      subtitle: params.reason || 'Requires visibility in Administrative Console.',
      accentColor: '#e11d48',
      rowsHtml: `
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Reference</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.reference}</td></tr>
        ${params.phone ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Phone</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.phone}</td></tr>` : ''}
        ${params.bundleTitle ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Bundle</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;">${params.bundleTitle}</td></tr>` : ''}
        ${params.amount !== undefined ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Amount</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#e11d48;text-align:right;">${formatGHS(params.amount)}</td></tr>` : ''}
        ${params.reason ? `<tr><td style="padding:9px 0;color:#64748b;">Reason</td><td style="padding:9px 0;font-weight:600;text-align:right;">${params.reason}</td></tr>` : ''}
      `,
    });
    const tgLines = [
      `<b>Order ${escapeTelegramHtml(params.status)}</b>`,
      `Ref: <code>${escapeTelegramHtml(params.reference)}</code>`,
    ];
    if (params.phone) tgLines.push(`Phone: <code>${escapeTelegramHtml(params.phone)}</code>`);
    if (params.bundleTitle) tgLines.push(`Bundle: ${escapeTelegramHtml(params.bundleTitle)}`);
    if (params.amount !== undefined) tgLines.push(`Amount: <b>${escapeTelegramHtml(formatGHS(params.amount))}</b>`);
    if (params.reason) tgLines.push(`Reason: ${escapeTelegramHtml(params.reason)}`);
    tgLines.push(`Time: ${escapeTelegramHtml(formatAccraTime())}`);

    await Promise.allSettled([
      dispatchLoggedEmail({
        eventType: `ORDER_${params.status.replace(/\s+/g, '_')}`,
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: params,
      }),
      sendTelegramAlert(tgLines.join('\n'), {
        eventType: `TG_ORDER_${params.status.replace(/\s+/g, '_')}`,
        metadata: params,
      }),
    ]);
  } catch (err) {
    console.error('notifyOrderRefundOrFailure non-blocking error:', err);
  }
}

/**
 * 5. Agent Withdrawal Request & Payout Status Alerts
 */
export async function notifyWithdrawalEvent(params: {
  action: 'REQUESTED' | 'APPROVED' | 'PAID' | 'REJECTED';
  momoNumber: string;
  amount: number;
  agentEmail?: string | null;
  reference?: string | null;
  reason?: string | null;
}): Promise<void> {
  try {
    const cfg = await getNotificationConfig();
    const subject = `[Payout ${params.action}] ${formatGHS(params.amount)} — MoMo ${params.momoNumber}`;
    const html = wrapAdminEmailCard({
      badge: `Agent Payout ${params.action}`,
      title: `${formatGHS(params.amount)} Withdrawal ${params.action}`,
      subtitle: `MoMo Recipient: ${params.momoNumber}`,
      accentColor: params.action === 'REJECTED' ? '#e11d48' : '#1677ff',
      rowsHtml: `
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Amount</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;color:#16a34a;text-align:right;">${formatGHS(params.amount)}</td></tr>
        <tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">MoMo Number</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:700;text-align:right;font-family:monospace;">${params.momoNumber}</td></tr>
        ${params.agentEmail ? `<tr><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;color:#64748b;">Agent</td><td style="padding:9px 0;border-bottom:1px solid #f1f5f9;font-weight:600;text-align:right;">${params.agentEmail}</td></tr>` : ''}
        ${params.reference ? `<tr><td style="padding:9px 0;color:#64748b;">Reference</td><td style="padding:9px 0;font-weight:600;text-align:right;font-family:monospace;">${params.reference}</td></tr>` : ''}
      `,
      footerNote:
        params.action === 'REQUESTED'
          ? 'Open Administrative Console → Payouts to review and mark Paid or Reject.'
          : params.reason || undefined,
    });

    const tgLines = [
      `<b>Agent Withdrawal ${escapeTelegramHtml(params.action)}</b>`,
      `Amount: <b>${escapeTelegramHtml(formatGHS(params.amount))}</b>`,
      `MoMo: <code>${escapeTelegramHtml(params.momoNumber)}</code>`,
    ];
    if (params.agentEmail) tgLines.push(`Agent: ${escapeTelegramHtml(params.agentEmail)}`);
    if (params.reference) tgLines.push(`Ref: <code>${escapeTelegramHtml(params.reference)}</code>`);
    if (params.reason) tgLines.push(`Note: ${escapeTelegramHtml(params.reason)}`);
    tgLines.push(`Time: ${escapeTelegramHtml(formatAccraTime())}`);

    const tasks: Promise<unknown>[] = [
      dispatchLoggedEmail({
        eventType: `WITHDRAWAL_${params.action}`,
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: params,
      }),
      sendTelegramAlert(tgLines.join('\n'), {
        eventType: `TG_WITHDRAWAL_${params.action}`,
        metadata: params,
      }),
    ];

    if (params.agentEmail && params.agentEmail.includes('@') && params.action !== 'REQUESTED') {
      tasks.push(
        dispatchLoggedEmail({
          eventType: `AGENT_PAYOUT_${params.action}`,
          to: params.agentEmail.trim(),
          subject: `Your XpressDataGH Payout (${formatGHS(params.amount)}) is ${params.action}`,
          html,
          metadata: params,
          allowSandboxFallback: false,
        })
      );
    }

    await Promise.allSettled(tasks);
  } catch (err) {
    console.error('notifyWithdrawalEvent non-blocking error:', err);
  }
}

/**
 * 6. Admin Security Telegram Alert
 */
export async function notifyAdminSecurityTelegram(params: {
  action: string;
  actorEmail: string;
  targetId?: string;
  reason?: string;
}): Promise<void> {
  const tgLines = [
    `<b>Security Alert: ${escapeTelegramHtml(params.action)}</b>`,
    `Actor: ${escapeTelegramHtml(params.actorEmail)}`,
  ];
  if (params.targetId) tgLines.push(`Target: <code>${escapeTelegramHtml(params.targetId)}</code>`);
  if (params.reason) tgLines.push(`Detail: ${escapeTelegramHtml(params.reason)}`);
  tgLines.push(`Time: ${escapeTelegramHtml(formatAccraTime())}`);

  await sendTelegramAlert(tgLines.join('\n'), {
    eventType: `TG_SECURITY_${params.action}`,
    metadata: params,
  });
}
