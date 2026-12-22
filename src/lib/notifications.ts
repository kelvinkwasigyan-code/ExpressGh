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
 * 1. New Order Alerts (Storefront & Agent Store) + Optional Customer Receipt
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

    await dispatchLoggedEmail({
      eventType: order.tier === 'agent' ? 'NEW_ORDER_AGENT' : 'NEW_ORDER_STOREFRONT',
      to: cfg.adminAlertEmail,
      subject,
      html,
      metadata: {
        reference: order.reference,
        channel: channelLabel,
        network: networkName,
        volume: order.volumeLabel,
        phone: order.phone,
        totalPaid: order.totalPaid,
        status: order.status,
      },
    });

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
      await dispatchLoggedEmail({
        eventType: 'CUSTOMER_ORDER_RECEIPT',
        to: customerEmail.trim(),
        subject: custSubject,
        html: custHtml,
        metadata: { reference: order.reference },
      });
    }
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

    await dispatchLoggedEmail({
      eventType: 'STOCK_WALLET_DEPOSIT',
      to: cfg.adminAlertEmail,
      subject,
      html,
      metadata: {
        amount: params.amount,
        reference: params.reference,
        newBalance: params.newBalance,
        resetToOk: shouldResetOk,
      },
    });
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

    // Detect automatic upstream Bundle Server top-up if balance jumped significantly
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
      await dispatchLoggedEmail({
        eventType: 'LOW_BALANCE_CRITICAL',
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: { balance: currentBalance, threshold: cfg.criticalThreshold },
      });
    } else if (alertLevelToSend === 'warning') {
      const subject = `[WARNING] Stock Wallet Balance Below ${formatGHS(cfg.warningThreshold)} (Current: ${formatGHS(currentBalance)})`;
      const html = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:22px;background:#fffbeb;border:1px solid #fde68a;border-radius:16px;color:#071b3a;">
          <h2 style="margin:0 0 8px;color:#d97706;">Low Stock Wallet Warning</h2>
          <p style="margin:0 0 12px;font-size:14px;">Your Bundle Server Stock Wallet balance is now <strong>${formatGHS(currentBalance)}</strong> (warning threshold: ${formatGHS(cfg.warningThreshold)}).</p>
          <p style="margin:0;font-size:13px;color:#475569;">No further warning emails will be sent unless the balance drops below the critical threshold (${formatGHS(cfg.criticalThreshold)}).</p>
        </div>
      `;
      await dispatchLoggedEmail({
        eventType: 'LOW_BALANCE_WARNING',
        to: cfg.adminAlertEmail,
        subject,
        html,
        metadata: { balance: currentBalance, threshold: cfg.warningThreshold },
      });
    }
  } catch (err) {
    console.error('evaluateStockWalletBalance non-blocking error:', err);
  }
}

/**
 * 4. Webhook Order Delivery / Failure Alerts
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
    await dispatchLoggedEmail({
      eventType: `WEBHOOK_${params.status.replace(/\s+/g, '_')}`,
      to: cfg.adminAlertEmail,
      subject,
      html,
      metadata: params,
    });
  } catch (err) {
    console.error('notifyWebhookOrderUpdate non-blocking error:', err);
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

    await dispatchLoggedEmail({
      eventType: `WITHDRAWAL_${params.action}`,
      to: cfg.adminAlertEmail,
      subject,
      html,
      metadata: params,
    });

    if (params.agentEmail && params.agentEmail.includes('@') && params.action !== 'REQUESTED') {
      await dispatchLoggedEmail({
        eventType: `AGENT_PAYOUT_${params.action}`,
        to: params.agentEmail.trim(),
        subject: `Your XpressDataGH Payout (${formatGHS(params.amount)}) is ${params.action}`,
        html,
        metadata: params,
      });
    }
  } catch (err) {
    console.error('notifyWithdrawalEvent non-blocking error:', err);
  }
}
