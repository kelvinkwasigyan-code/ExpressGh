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

export function escapeTelegramHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
    });

    await writeNotificationLog({
      eventType: params.eventType,
      recipient: recipientLabel,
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
    const networkName =
      order.network === 'YELLO'
        ? 'MTN'
        : order.network === 'TELECEL'
        ? 'Telecel'
        : order.network === 'AIRTELTIGO'
        ? 'AirtelTigo'
        : order.network;

    const subject = `[${order.status}] New ${channelLabel} Order ${order.reference} — ${networkName} ${order.volumeLabel} (${formatGHS(order.totalPaid)})`;
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:22px;background:#f8fafc;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 6px;color:#071b3a;">New ${channelLabel} Order</h2>
        <p style="margin:0 0 16px;font-size:13px;color:#475569;">Reference: <strong>${order.reference}</strong></p>
        <table style="width:100%;font-size:13px;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;">
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Channel</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${channelLabel}</td></tr>
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Network &amp; Size</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${networkName} • ${order.volumeLabel} (${order.bundleTitle})</td></tr>
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Recipient Phone</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${order.phone}</td></tr>
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Amount Paid</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#16a34a;">${formatGHS(order.totalPaid)}</td></tr>
          <tr><td style="padding:9px 12px;color:#64748b;">Status</td><td style="padding:9px 12px;font-weight:700;">${order.status}</td></tr>
        </table>
      </div>
    `;

    const isStuckOrFailed = order.status === 'ON HOLD' || order.status === 'REFUNDED';
    const tgHeader = isStuckOrFailed
      ? `⚠️ <b>Order Stuck / Failed (${escapeTelegramHtml(order.status)})</b>`
      : `🛒 <b>New ${escapeTelegramHtml(channelLabel)} Order</b>`;

    const tgHtml = [
      tgHeader,
      `<b>Ref:</b> <code>${escapeTelegramHtml(order.reference)}</code>`,
      `<b>Channel:</b> ${escapeTelegramHtml(channelLabel)}`,
      `<b>Bundle:</b> ${escapeTelegramHtml(networkName)} ${escapeTelegramHtml(order.volumeLabel)} (${escapeTelegramHtml(order.bundleTitle)})`,
      `<b>Recipient:</b> <code>${escapeTelegramHtml(order.phone)}</code>`,
      `<b>Paid:</b> ${escapeTelegramHtml(formatGHS(order.totalPaid))}`,
      `<b>Status:</b> ${escapeTelegramHtml(order.status)}`,
    ].join('\n');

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
      const custSubject = `Your ${BRAND_INFO.name} Order ${order.reference} (${networkName} ${order.volumeLabel})`;
      const custHtml = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
          <h2 style="margin:0 0 8px;color:#1677ff;">Order Confirmed</h2>
          <p style="margin:0 0 14px;font-size:14px;">Hi ${order.customerName || 'Customer'}, your order <strong>${order.reference}</strong> for <strong>${networkName} ${order.volumeLabel}</strong> to <strong>${order.phone}</strong> is currently <strong>${order.status}</strong>.</p>
          <p style="margin:0 0 14px;font-size:13px;color:#475569;">Amount Paid: <strong>${formatGHS(order.totalPaid)}</strong></p>
          <p style="margin:0;font-size:12px;color:#64748b;">Need help? WhatsApp ${BRAND_INFO.whatsappDisplay} or reply to ${BRAND_INFO.supportEmail}.</p>
        </div>
      `;
      tasks.push(
        dispatchLoggedEmail({
          eventType: 'CUSTOMER_ORDER_RECEIPT',
          to: customerEmail.trim(),
          subject: custSubject,
          html: custHtml,
          metadata: { reference: order.reference },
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
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:22px;background:#f8fafc;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 8px;color:#16a34a;">Stock Wallet Deposit Confirmed</h2>
        <p style="margin:0 0 14px;font-size:13px;color:#475569;">Your upstream Stock API Wallet has been credited.</p>
        <table style="width:100%;font-size:13px;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;">
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Deposit Amount</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;color:#16a34a;">+${formatGHS(params.amount)}</td></tr>
          <tr><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;">Reference</td><td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;font-weight:700;">${params.reference}</td></tr>
          <tr><td style="padding:9px 12px;color:#64748b;">Updated Stock Balance</td><td style="padding:9px 12px;font-weight:700;color:#1677ff;">${formatGHS(params.newBalance)}</td></tr>
        </table>
      </div>
    `;

    const tgHtml = [
      `💰 <b>Stock Wallet Deposit Confirmed</b>`,
      `<b>Deposited:</b> +${escapeTelegramHtml(formatGHS(params.amount))}`,
      `<b>Reference:</b> <code>${escapeTelegramHtml(params.reference)}</code>`,
      `<b>Updated Balance:</b> ${escapeTelegramHtml(formatGHS(params.newBalance))}`,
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
      const subject = `[CRITICAL] Stock Wallet Low Balance (${formatGHS(currentBalance)}) — Top Up Required`;
      const html = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:22px;background:#fef2f2;border:1px solid #fecaca;border-radius:16px;color:#071b3a;">
          <h2 style="margin:0 0 8px;color:#e11d48;">Critical Low Stock Balance</h2>
          <p style="margin:0 0 12px;font-size:14px;">Your Bundle Server Stock Wallet has dropped to <strong>${formatGHS(currentBalance)}</strong> (critical threshold: ${formatGHS(cfg.criticalThreshold)}).</p>
          <p style="margin:0;font-size:13px;color:#475569;">Please top up your Bundle Server wallet immediately so customer and agent orders do not go on hold.</p>
        </div>
      `;
      const tgHtml = [
        `🚨 <b>CRITICAL Low Stock Wallet Balance</b>`,
        `<b>Current Balance:</b> ${escapeTelegramHtml(formatGHS(currentBalance))}`,
        `<b>Critical Threshold:</b> ${escapeTelegramHtml(formatGHS(cfg.criticalThreshold))}`,
        `Top up Bundle Server immediately to prevent orders from going on hold.`,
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
      const subject = `[WARNING] Stock Wallet Balance Below ${formatGHS(cfg.warningThreshold)} (Current: ${formatGHS(currentBalance)})`;
      const html = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:22px;background:#fffbeb;border:1px solid #fde68a;border-radius:16px;color:#071b3a;">
          <h2 style="margin:0 0 8px;color:#d97706;">Low Stock Wallet Warning</h2>
          <p style="margin:0 0 12px;font-size:14px;">Your Bundle Server Stock Wallet balance is now <strong>${formatGHS(currentBalance)}</strong> (warning threshold: ${formatGHS(cfg.warningThreshold)}).</p>
          <p style="margin:0;font-size:13px;color:#475569;">No further warning emails will be sent unless the balance drops below the critical threshold (${formatGHS(cfg.criticalThreshold)}).</p>
        </div>
      `;
      const tgHtml = [
        `⚠️ <b>Low Stock Wallet Warning</b>`,
        `<b>Current Balance:</b> ${escapeTelegramHtml(formatGHS(currentBalance))}`,
        `<b>Warning Threshold:</b> ${escapeTelegramHtml(formatGHS(cfg.warningThreshold))}`,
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
}): Promise<void> {
  try {
    const cfg = await getNotificationConfig();
    const subject = `[${params.status}] Order ${params.reference} (${params.event})`;
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 8px;">Bundle Server Webhook Update</h2>
        <p style="font-size:14px;">Order <strong>${params.reference}</strong> updated to <strong>${params.status}</strong> via event <code>${params.event}</code>.</p>
      </div>
    `;
    const icon = params.status === 'DELIVERED' ? '✅' : '⚠️';
    const tgHtml = [
      `${icon} <b>Order ${escapeTelegramHtml(params.status)}</b>`,
      `<b>Ref:</b> <code>${escapeTelegramHtml(params.reference)}</code>`,
      `<b>Event:</b> <code>${escapeTelegramHtml(params.event)}</code>`,
    ].join('\n');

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
    const subject = `[${params.status}] Order ${params.reference}${params.amount ? ` (${formatGHS(params.amount)})` : ''}`;
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#fef2f2;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 8px;color:#e11d48;">Order ${params.status}</h2>
        <p style="margin:4px 0;font-size:13px;"><strong>Reference:</strong> ${params.reference}</p>
        ${params.phone ? `<p style="margin:4px 0;font-size:13px;"><strong>Phone:</strong> ${params.phone}</p>` : ''}
        ${params.bundleTitle ? `<p style="margin:4px 0;font-size:13px;"><strong>Bundle:</strong> ${params.bundleTitle}</p>` : ''}
        ${params.amount !== undefined ? `<p style="margin:4px 0;font-size:13px;"><strong>Amount:</strong> ${formatGHS(params.amount)}</p>` : ''}
        ${params.reason ? `<p style="margin:4px 0;font-size:13px;"><strong>Reason:</strong> ${params.reason}</p>` : ''}
      </div>
    `;
    const tgLines = [
      `↩️ <b>Order ${escapeTelegramHtml(params.status)}</b>`,
      `<b>Ref:</b> <code>${escapeTelegramHtml(params.reference)}</code>`,
    ];
    if (params.phone) tgLines.push(`<b>Phone:</b> <code>${escapeTelegramHtml(params.phone)}</code>`);
    if (params.bundleTitle) tgLines.push(`<b>Bundle:</b> ${escapeTelegramHtml(params.bundleTitle)}`);
    if (params.amount !== undefined) tgLines.push(`<b>Amount:</b> ${escapeTelegramHtml(formatGHS(params.amount))}`);
    if (params.reason) tgLines.push(`<b>Reason:</b> ${escapeTelegramHtml(params.reason)}`);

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
    const subject = `[Withdrawal ${params.action}] ${formatGHS(params.amount)} — MoMo ${params.momoNumber}`;
    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:20px;background:#f8fafc;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 8px;">Agent Withdrawal ${params.action}</h2>
        <p style="margin:4px 0;font-size:13px;"><strong>Amount:</strong> ${formatGHS(params.amount)}</p>
        <p style="margin:4px 0;font-size:13px;"><strong>MoMo Number:</strong> ${params.momoNumber}</p>
        ${params.agentEmail ? `<p style="margin:4px 0;font-size:13px;"><strong>Agent:</strong> ${params.agentEmail}</p>` : ''}
        ${params.reference ? `<p style="margin:4px 0;font-size:13px;"><strong>Reference:</strong> ${params.reference}</p>` : ''}
        ${params.reason ? `<p style="margin:4px 0;font-size:13px;"><strong>Note:</strong> ${params.reason}</p>` : ''}
      </div>
    `;

    const tgLines = [
      `💸 <b>Agent Withdrawal ${escapeTelegramHtml(params.action)}</b>`,
      `<b>Amount:</b> ${escapeTelegramHtml(formatGHS(params.amount))}`,
      `<b>MoMo:</b> <code>${escapeTelegramHtml(params.momoNumber)}</code>`,
    ];
    if (params.agentEmail) tgLines.push(`<b>Agent:</b> ${escapeTelegramHtml(params.agentEmail)}`);
    if (params.reference) tgLines.push(`<b>Ref:</b> <code>${escapeTelegramHtml(params.reference)}</code>`);
    if (params.reason) tgLines.push(`<b>Note:</b> ${escapeTelegramHtml(params.reason)}`);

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
    `🔐 <b>Admin Security Alert: ${escapeTelegramHtml(params.action)}</b>`,
    `<b>Actor:</b> ${escapeTelegramHtml(params.actorEmail)}`,
  ];
  if (params.targetId) tgLines.push(`<b>Target:</b> <code>${escapeTelegramHtml(params.targetId)}</code>`);
  if (params.reason) tgLines.push(`<b>Detail:</b> ${escapeTelegramHtml(params.reason)}`);

  await sendTelegramAlert(tgLines.join('\n'), {
    eventType: `TG_SECURITY_${params.action}`,
    metadata: params,
  });
}
