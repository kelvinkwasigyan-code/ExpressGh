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

    let securityEmailAlertsEnabled = true;
    if (isSupabaseAdminConfigured()) {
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

      const { data: secRow } = await admin
        .from('platform_settings')
        .select('value')
        .eq('key', 'security_policy')
        .single();
      const policy = (secRow?.value || {}) as { securityEmailAlerts?: boolean };
      if (typeof policy.securityEmailAlerts === 'boolean') {
        securityEmailAlertsEnabled = policy.securityEmailAlerts;
      }
    }

    const sensitiveActions = new Set([
      'ADMIN_LOGIN',
      'WALLET_ADJUSTED',
      'WITHDRAWAL_PAID',
      'WITHDRAWAL_APPROVED',
      'USER_ROLE_CHANGED',
      'SESSION_SIGN_OUT_OTHERS',
      'ADMIN_PASSWORD_CHANGED',
    ]);
    if (
      isResendConfigured() &&
      securityEmailAlertsEnabled &&
      (sensitiveActions.has(params.action) || isSecurityChange)
    ) {
      const alertTo = process.env.ADMIN_ALERT_EMAIL?.trim() || 'support@xpressdatagh.com';
      await sendResendEmail({
        to: alertTo,
        subject: `🔐🛡️ [HIGH-PRIORITY SECURITY ALERT] ${params.action} — XpressDataGH`,
        html: `
          <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;background:#f3f6fa;padding:20px;border-radius:20px;color:#071b3a;">
            <div style="background:linear-gradient(135deg,#071b3a 0%,#145da0 55%,#1677ff 100%);color:#ffffff;padding:20px 24px;border-radius:16px 16px 0 0;">
              <div style="display:inline-block;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,0.16);font-size:11px;font-weight:800;text-transform:uppercase;">
                🔐🛡️ High-Priority Security Event
              </div>
              <h2 style="margin:10px 0 0;font-size:18px;font-weight:800;color:#ffffff;">${params.action}</h2>
            </div>
            <div style="background:#ffffff;padding:18px 24px;border:1px solid #e2e8f0;border-top:3px solid #e11d48;border-radius:0 0 16px 16px;font-size:13px;">
              <p style="margin:6px 0;">👤 <strong>Actor:</strong> ${params.actorEmail}</p>
              <p style="margin:6px 0;">🎯 <strong>Target:</strong> ${params.targetId || '—'}</p>
              <p style="margin:6px 0;">📝 <strong>Detail:</strong> ${params.reason || '—'}</p>
            </div>
          </div>
        `,
      });
    }
  } catch (err) {
    console.error('Failed to write admin_audit_logs:', err);
  }
}
