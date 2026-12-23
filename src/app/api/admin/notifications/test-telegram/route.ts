import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { escapeTelegramHtml, formatAccraTime, getNotificationConfig, sendTelegramAlert } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const cfg = await getNotificationConfig();
  const msg = [
    `<b>XpressDataGH Alerts Online</b>`,
    `Triggered by: ${escapeTelegramHtml(auth.actorEmail)}`,
    `Warning limit: GHS ${escapeTelegramHtml(cfg.warningThreshold)}`,
    `Critical limit: GHS ${escapeTelegramHtml(cfg.criticalThreshold)}`,
    `Time: ${escapeTelegramHtml(formatAccraTime())}`,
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
