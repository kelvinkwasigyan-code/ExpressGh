import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/admin-auth';
import { escapeTelegramHtml, formatAccraTime, getNotificationConfig, sendTelegramAlert } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  const cfg = await getNotificationConfig();
  const msg = [
    `🚀🔔 <b>XPRESSDATAGH COMMAND ALERTS ONLINE!</b> 🔔🚀`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `👤 <b>Triggered By:</b> ${escapeTelegramHtml(auth.actorEmail)}`,
    `⚠️ <b>Warning Limit:</b> GHS ${escapeTelegramHtml(cfg.warningThreshold)}`,
    `🚨 <b>Critical Limit:</b> GHS ${escapeTelegramHtml(cfg.criticalThreshold)}`,
    `🕒 <b>Time:</b> ${escapeTelegramHtml(formatAccraTime())}`,
    `━━━━━━━━━━━━━━━━━━━━━━`,
    `⚡ <i>Real-time Orders, Stock Deposits, Payouts &amp; Security alerts are armed!</i>`,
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
