import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import {
  dispatchLoggedEmail,
  getNotificationConfig,
  notifyStockWalletDeposit,
} from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      action?: 'update_config' | 'test_alert' | 'record_deposit';
      adminAlertEmail?: string;
      warningThreshold?: number;
      criticalThreshold?: number;
      amount?: number;
      reference?: string;
      newBalance?: number;
    };

    if (body.action === 'test_alert') {
      const cfg = await getNotificationConfig();
      const targetEmail = body.adminAlertEmail?.trim() || cfg.adminAlertEmail;
      const res = await dispatchLoggedEmail({
        eventType: 'TEST_ALERT',
        to: targetEmail,
        subject: '[Test Alert] XpressDataGH Notification System Online',
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:0 auto;padding:22px;background:#f8fafc;border-radius:16px;color:#071b3a;">
            <h2 style="margin:0 0 8px;color:#1677ff;">Notification Test Successful</h2>
            <p style="margin:0 0 12px;font-size:14px;">Resend email alerts are active for XpressDataGH.</p>
            <p style="margin:0;font-size:12px;color:#64748b;">Low-balance thresholds: Warning &le; GHS ${cfg.warningThreshold}, Critical &le; GHS ${cfg.criticalThreshold}.</p>
          </div>
        `,
      });
      if (!res.ok) {
        return NextResponse.json({ error: res.error || 'Test email failed.' }, { status: 500 });
      }
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'record_deposit') {
      const amount = Number(body.amount || 0);
      const newBalance = Number(body.newBalance || 0);
      const reference = String(body.reference || `DEP-${Date.now().toString().slice(-6)}`).trim();
      if (amount <= 0) {
        return NextResponse.json({ error: 'Valid deposit amount is required.' }, { status: 400 });
      }
      await notifyStockWalletDeposit({ amount, reference, newBalance });
      await logAdminAudit({
        actorId: auth.actorId,
        actorEmail: auth.actorEmail,
        action: 'STOCK_DEPOSIT_LOGGED',
        targetType: 'stock_wallet',
        targetId: reference,
        metadata: { amount, newBalance },
      });
      return NextResponse.json({ ok: true });
    }

    if (!isSupabaseAdminConfigured()) {
      return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
    }

    const warning = Number(body.warningThreshold ?? 150);
    const critical = Number(body.criticalThreshold ?? 50);
    const adminAlertEmail = String(body.adminAlertEmail || '').trim() || null;

    const admin = createAdminClient();
    const { error } = await admin.from('notification_state').upsert({
      id: 'default',
      warning_balance_threshold: warning,
      critical_balance_threshold: critical,
      admin_alert_email: adminAlertEmail,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'NOTIFICATION_SETTINGS_UPDATED',
      targetType: 'notification_state',
      targetId: 'default',
      metadata: { warning, critical, adminAlertEmail },
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Notification action failed' },
      { status: 500 }
    );
  }
}
