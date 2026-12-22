import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ banner: { enabled: false } });
  }

  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from('platform_settings')
      .select('value')
      .eq('key', 'storefront_banner')
      .single();

    return NextResponse.json({ banner: data?.value || { enabled: false } });
  } catch {
    return NextResponse.json({ banner: { enabled: false } });
  }
}
