import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { hashAdminPassword, logAdminAudit, requireAdminApi, verifyAdminPassword } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      currentPassword?: string;
      newPassword?: string;
    };

    const currentPassword = String(body.currentPassword || '').trim();
    const newPassword = String(body.newPassword || '').trim();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: 'Current password and new password are required.' }, { status: 400 });
    }

    if (newPassword.length < 8) {
      return NextResponse.json({ error: 'New password must be at least 8 characters.' }, { status: 400 });
    }

    const validCurrent = await verifyAdminPassword(currentPassword);
    if (!validCurrent) {
      return NextResponse.json({ error: 'Current password is incorrect.' }, { status: 401 });
    }

    const hash = await hashAdminPassword(newPassword);
    const admin = createAdminClient();
    const { error } = await admin.from('platform_settings').upsert({
      key: 'admin_password',
      value: { hash },
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'ADMIN_PASSWORD_CHANGED',
      targetType: 'security',
      targetId: 'admin_password',
      reason: 'Admin updated console password',
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Password update failed' },
      { status: 500 }
    );
  }
}
