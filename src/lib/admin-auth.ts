import { NextResponse } from 'next/server';
import { createAdminClient, createClient, isSupabaseAdminConfigured, isSupabaseConfigured } from '@/lib/supabase/server';
import { isResendConfigured, sendResendEmail } from '@/lib/resend';
import { notifyAdminSecurityTelegram } from '@/lib/notifications';

export interface AdminAuthResult {
  ok: true;
  actorId: string | null;
  actorEmail: string;
}

export interface AdminAuthFailure {
  ok: false;
  response: NextResponse;
}

export async function hashAdminPassword(raw: string): Promise<string> {
  const bytes = new TextEncoder().encode(raw);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function verifyAdminPassword(candidate: string): Promise<boolean> {
  if (!candidate) return false;
  if (isSupabaseAdminConfigured()) {
    try {
      const admin = createAdminClient();
      const { data } = await admin
        .from('platform_settings')
        .select('value')
        .eq('key', 'admin_password')
        .single();
      const storedHash = (data?.value as { hash?: string } | null)?.hash;
      if (storedHash) {
        const candidateHash = await hashAdminPassword(candidate);
        return candidateHash === storedHash;
      }
    } catch {
      // Table or row may not exist yet; fall back to default password
    }
  }
  const fallback =
    process.env.ADMIN_CONSOLE_PASSWORD?.trim() ||
    process.env.ADMIN_CONSOLE_PIN?.trim() ||
    'Dagodzo*9668#';
  return candidate === fallback;
}

/**
 * Verifies that the request comes from an authenticated admin:
 * 1) Valid Supabase session where profiles.role === 'admin', OR
 * 2) Valid x-admin-password / x-admin-pin header matching stored hash or default password.
 * Returns 401 if unauthenticated, 403 if authenticated non-admin.
 */
export async function requireAdminApi(request: Request): Promise<AdminAuthResult | AdminAuthFailure> {
  const hasPasswordHeader =
    request.headers.has('x-admin-password') || request.headers.has('x-admin-pin');
  const pwd = (request.headers.get('x-admin-password') || request.headers.get('x-admin-pin') || '').trim();

  // Whenever a password header is sent (Admin Console gate), it MUST match the valid admin password.
  if (hasPasswordHeader) {
    const passwordValid = pwd ? await verifyAdminPassword(pwd) : false;
    if (!passwordValid) {
      return {
        ok: false,
        response: NextResponse.json({ error: 'Invalid admin password.' }, { status: 401 }),
      };
    }

    let actorId: string | null = null;
    let actorEmail = 'console-admin';
    if (isSupabaseConfigured()) {
      try {
        const supabase = await createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          actorId = user.id;
          actorEmail = user.email || 'console-admin';
        }
      } catch {
        // ignore optional session enrichment
      }
    }

    return {
      ok: true,
      actorId,
      actorEmail,
    };
  }

  // Fallback for server/API requests without password header: require authenticated Supabase user with role = 'admin'.
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const db = isSupabaseAdminConfigured() ? createAdminClient() : supabase;
        const { data: profile } = await db
          .from('profiles')
          .select('role, email')
          .eq('id', user.id)
          .single();

        if (profile?.role === 'admin') {
          return {
            ok: true,
            actorId: user.id,
            actorEmail: profile.email || user.email || 'admin@xpressdatagh.com',
          };
        }

        return {
          ok: false,
          response: NextResponse.json({ error: 'Forbidden: admin role required.' }, { status: 403 }),
        };
      }
    } catch {
      // Fall through to 401
    }
  }

  return {
    ok: false,
    response: NextResponse.json({ error: 'Unauthorized: admin authentication required.' }, { status: 401 }),
  };
}

export async function logAdminAudit(params: {
  actorId: string | null;
  actorEmail: string;
  action: string;
  targetType?: string;
  targetId?: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    const isLargeWalletAdjust =
      params.action === 'WALLET_ADJUSTED' &&
      Math.abs(Number(params.metadata?.delta || 0)) >= 100;
    const isSecurityChange =
      params.action === 'SETTINGS_UPDATED' && params.targetId === 'security_policy';
    const shouldTelegramSecurity =
      params.action === 'ADMIN_LOGIN' ||
      params.action === 'ADMIN_PASSWORD_CHANGED' ||
      params.action === 'SESSION_SIGN_OUT_OTHERS' ||
      params.action === 'USER_ROLE_CHANGED' ||
      isSecurityChange ||
      isLargeWalletAdjust;

    if (shouldTelegramSecurity) {
      await notifyAdminSecurityTelegram({
        action: params.action,
        actorEmail: params.actorEmail,
        targetId: params.targetId,
        reason: params.reason,
      });
    }

    if (!isSupabaseAdminConfigured()) return;

    const admin = createAdminClient();
    await admin.from('admin_audit_logs').insert({
      actor_id: params.actorId,
      actor_email: params.actorEmail,
      action: params.action,
      target_type: params.targetType ?? null,
      target_id: params.targetId ?? null,
      reason: params.reason ?? null,
      metadata: params.metadata ?? {},
    });

    const sensitiveActions = new Set([
      'ADMIN_LOGIN',
      'WALLET_ADJUSTED',
      'WITHDRAWAL_PAID',
      'WITHDRAWAL_APPROVED',
      'USER_ROLE_CHANGED',
      'SESSION_SIGN_OUT_OTHERS',
      'ADMIN_PASSWORD_CHANGED',
    ]);
    if (isResendConfigured() && (sensitiveActions.has(params.action) || isSecurityChange)) {
      const { data: secRow } = await admin
        .from('platform_settings')
        .select('value')
        .eq('key', 'security_policy')
        .single();
      const policy = (secRow?.value || {}) as { securityEmailAlerts?: boolean };
      if (policy.securityEmailAlerts) {
        const alertTo = process.env.ADMIN_ALERT_EMAIL?.trim() || 'support@xpressdatagh.com';
        await sendResendEmail({
          to: alertTo,
          subject: `[Security Alert] ${params.action} on XpressDataGH`,
          html: `<div style="font-family:Inter,Arial,sans-serif;padding:20px;background:#f8fafc;border-radius:12px;color:#071b3a;">
            <h3 style="margin:0 0 8px;">Admin Security Event: ${params.action}</h3>
            <p style="margin:4px 0;font-size:13px;"><strong>Actor:</strong> ${params.actorEmail}</p>
            <p style="margin:4px 0;font-size:13px;"><strong>Target:</strong> ${params.targetId || '—'}</p>
            <p style="margin:4px 0;font-size:13px;"><strong>Reason:</strong> ${params.reason || '—'}</p>
          </div>`,
        });
      }
    }
  } catch (err) {
    console.error('Failed to write admin_audit_logs:', err);
  }
}
