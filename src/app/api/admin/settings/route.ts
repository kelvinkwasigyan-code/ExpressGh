import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { setMemoryServiceKillswitches, type ServiceKillswitches } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  try {
    const body = (await request.json()) as {
      key?: string;
      value?: Record<string, unknown>;
    };

    if (!body.key || !body.value) {
      return NextResponse.json({ error: 'key and value are required.' }, { status: 400 });
    }

    if (body.key === 'service_killswitches') {
      setMemoryServiceKillswitches(body.value as Partial<ServiceKillswitches>);
    }

    if (isSupabaseAdminConfigured()) {
      const admin = createAdminClient();
      const { error } = await admin.from('platform_settings').upsert({
        key: body.key,
        value: body.value,
        updated_at: new Date().toISOString(),
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else if (body.key !== 'service_killswitches') {
      return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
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
