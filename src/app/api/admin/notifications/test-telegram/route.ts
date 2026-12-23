import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { escapeTelegramHtml, getNotificationConfig, sendTelegramAlert } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const cfg = await getNotificationConfig();
  const msg = [
    `✅ <b>XpressDataGH Telegram Alerts Online</b>`,
    `<b>Actor:</b> ${escapeTelegramHtml(auth.actorEmail)}`,
    `<b>Warning Threshold:</b> GHS ${escapeTelegramHtml(cfg.warningThreshold)}`,
    `<b>Critical Threshold:</b> GHS ${escapeTelegramHtml(cfg.criticalThreshold)}`,
    `<b>Time:</b> ${escapeTelegramHtml(new Date().toISOString())}`,
  ].join('\n');

  const res = await sendTelegramAlert(msg, {
    eventType: 'TEST_TELEGRAM_ALERT',
    force: true,
  });

  if (!res.ok) {
    return NextResponse.json(
      { ok: false, error: res.error || 'Telegram test alert failed.' },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
