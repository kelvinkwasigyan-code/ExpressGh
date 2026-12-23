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
        subject: '[Test Alert] XpressDataGH Notifications Online',
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;background:#f3f6fa;padding:20px;border-radius:16px;color:#071b3a;">
            <div style="background:linear-gradient(135deg,#071b3a 0%,#145da0 55%,#1677ff 100%);color:#ffffff;padding:20px 24px;border-radius:12px 12px 0 0;">
              <h2 style="margin:0 0 4px;font-size:18px;font-weight:700;color:#ffffff;">Email Alerts Active</h2>
              <p style="margin:0;font-size:13px;color:#bae6fd;">Orders, stock deposits, payouts, and security alerts are enabled.</p>
            </div>
            <div style="background:#ffffff;padding:18px 24px;border:1px solid #e2e8f0;border-top:0;border-radius:0 0 12px 12px;font-size:13px;">
              <p style="margin:0 0 6px;"><strong>Warning threshold:</strong> &le; GHS ${cfg.warningThreshold}</p>
              <p style="margin:0;"><strong>Critical threshold:</strong> &le; GHS ${cfg.criticalThreshold}</p>
            </div>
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
