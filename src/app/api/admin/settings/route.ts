import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      key?: string;
      value?: Record<string, unknown>;
    };

    if (!body.key || !body.value) {
      return NextResponse.json({ error: 'key and value are required.' }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error } = await admin.from('platform_settings').upsert({
      key: body.key,
      value: body.value,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await logAdminAudit({
      actorId: auth.actorId,
      actorEmail: auth.actorEmail,
      action: 'SETTINGS_UPDATED',
      targetType: 'platform_settings',
      targetId: body.key,
      metadata: body.value,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Settings update failed' },
      { status: 500 }
    );
  }
}
