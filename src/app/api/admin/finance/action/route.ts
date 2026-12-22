import { NextResponse } from 'next/server';
import { createAdminClient, isSupabaseAdminConfigured } from '@/lib/supabase/server';
import { logAdminAudit, requireAdminApi } from '@/lib/admin-auth';
import { notifyWithdrawalEvent } from '@/lib/notifications';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireAdminApi(request);
  if (!auth.ok) return auth.response;

  if (!isSupabaseAdminConfigured()) {
    return NextResponse.json({ error: 'Supabase admin not configured.' }, { status: 500 });
  }

  try {
    const body = (await request.json()) as {
      action?: 'approve_withdrawal' | 'pay_withdrawal' | 'reject_withdrawal' | 'create_promo' | 'toggle_promo';
      withdrawalId?: string;
      transferReference?: string;
      reason?: string;
      code?: string;
      discountPercent?: number;
      maxUses?: number;
      promoId?: string;
      isActive?: boolean;
    };

    const admin = createAdminClient();

    if (body.action === 'create_promo' && body.code) {
      const { error } = await admin.from('promo_codes').insert({
        code: body.code.trim().toUpperCase(),
        discount_percent: body.discountPercent ?? 5,
        max_uses: body.maxUses ?? 100,
        is_active: true,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAdminAudit({
        actorId: auth.actorId,
        actorEmail: auth.actorEmail,
        action: 'PROMO_CREATED',
        targetType: 'promo_code',
        targetId: body.code.trim().toUpperCase(),
      });
      return NextResponse.json({ ok: true });
    }

    if (body.action === 'toggle_promo' && body.promoId) {
      const { error } = await admin
        .from('promo_codes')
        .update({ is_active: Boolean(body.isActive) })
        .eq('id', body.promoId);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });

      await logAdminAudit({
        actorId: auth.actorId,
        actorEmail: auth.actorEmail,
        action: 'PROMO_TOGGLED',
        targetType: 'promo_code',
        targetId: body.promoId,
        metadata: { isActive: Boolean(body.isActive) },
      });
      return NextResponse.json({ ok: true });
    }

    if (body.withdrawalId && (body.action === 'approve_withdrawal' || body.action === 'pay_withdrawal' || body.action === 'reject_withdrawal')) {
      const { data: wd, error: wdErr } = await admin
        .from('withdrawals')
        .select('*')
        .eq('id', body.withdrawalId)
        .single();

      if (wdErr || !wd) {
        return NextResponse.json({ error: 'Withdrawal not found.' }, { status: 404 });
      }

      const nextStatus =
        body.action === 'approve_withdrawal'
          ? 'APPROVED'
          : body.action === 'pay_withdrawal'
          ? 'PAID'
          : 'REJECTED';

      const { error: updErr } = await admin
        .from('withdrawals')
        .update({
          status: nextStatus,
          transfer_reference: body.transferReference || wd.transfer_reference || null,
          rejection_reason: body.reason || wd.rejection_reason || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', wd.id);

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

      if (nextStatus === 'REJECTED' && wd.status !== 'REJECTED' && wd.agent_id) {
        const { data: prof } = await admin
          .from('profiles')
          .select('wallet_balance')
          .eq('id', wd.agent_id)
          .single();
        const nextBal = Number((Number(prof?.wallet_balance || 0) + Number(wd.amount || 0)).toFixed(2));
        await admin.from('profiles').update({ wallet_balance: nextBal }).eq('id', wd.agent_id);
      }

      await Promise.allSettled([
        logAdminAudit({
          actorId: auth.actorId,
          actorEmail: auth.actorEmail,
          action: `WITHDRAWAL_${nextStatus}`,
          targetType: 'withdrawal',
          targetId: String(wd.id),
          reason: body.reason || body.transferReference || `Marked ${nextStatus}`,
        }),
        notifyWithdrawalEvent({
          action: nextStatus,
          momoNumber: String(wd.momo_number || ''),
          amount: Number(wd.amount || 0),
          agentEmail: wd.agent_email ? String(wd.agent_email) : null,
          reference: body.transferReference || wd.transfer_reference || null,
          reason: body.reason || null,
        }),
      ]);

      return NextResponse.json({ ok: true, status: nextStatus });
    }

    return NextResponse.json({ error: 'Invalid finance action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Finance action failed' },
      { status: 500 }
    );
  }
}
