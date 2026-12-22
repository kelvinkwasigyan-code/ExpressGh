import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { sendResendEmail } from '@/lib/resend';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      audience?: 'all' | 'agents';
      subject?: string;
      message?: string;
    };

    if (!body.subject?.trim() || !body.message?.trim()) {
      return NextResponse.json({ error: 'Subject and message are required.' }, { status: 400 });
    }

    let recipients: string[] = [];
    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      let query = admin.from('profiles').select('email').not('email', 'is', null);
      if (body.audience === 'agents') {
        query = query.eq('role', 'agent');
      }
      const { data } = await query.limit(500);
      recipients = (data || [])
        .map((r) => String(r.email || '').trim())
        .filter((e) => e.includes('@'));
    }

    if (recipients.length === 0) {
      return NextResponse.json({ error: 'No recipient emails found for the selected audience.' }, { status: 400 });
    }

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;border-radius:16px;color:#071b3a;">
        <h2 style="margin:0 0 12px;color:#071b3a;">${body.subject.trim()}</h2>
        <div style="font-size:14px;line-height:1.6;color:#334155;white-space:pre-wrap;">${body.message.trim()}</div>
        <p style="margin-top:20px;font-size:12px;color:#64748b;">XpressDataGH • xpressdatagh.com</p>
      </div>
    `;

    const res = await sendResendEmail({
      to: recipients,
      subject: body.subject.trim(),
      html,
    });

    if (!res.ok) {
      return NextResponse.json({ error: res.error || 'Failed to send broadcast.' }, { status: 500 });
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'BROADCAST_SENT',
      targetType: 'communications',
      targetId: body.audience || 'all',
      reason: body.subject.trim(),
      metadata: { recipientCount: recipients.length },
    });

    return NextResponse.json({ ok: true, recipientCount: recipients.length });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Broadcast failed' },
      { status: 500 }
    );
  }
}
