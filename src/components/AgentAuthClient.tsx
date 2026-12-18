'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, ArrowLeft, Loader2, AlertTriangle, CheckCircle2, UserPlus, LogIn } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export function AgentAuthClient() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!email.trim() || !password.trim()) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        setSuccess('Signed in! Redirecting to Agent Storefront...');
        router.push('/buy?tier=agent');
      } else {
        if (!fullName.trim() || !phone.trim()) {
          setError('Please enter your full name and phone number.');
          return;
        }
        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: phone.trim(),
              role: 'agent',
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        setSuccess('Agent account created! Check your email to confirm, or sign in now.');
      }
    } catch {
      setError('Could not connect to authentication service. Check your Supabase keys in .env.local.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-md rounded-[28px] bg-white/90 backdrop-blur-xl border border-slate-200/80 shadow-[0_20px_50px_rgba(7,27,58,0.10)] overflow-hidden animate-sheet-up">
        <div className="px-6 py-6 bg-[#071B3A] text-white space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[#00D9FF] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Agent Portal
            </div>
            <Link
              href="/buy"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-300 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Store
            </Link>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Agent Sign In' : 'Become an Agent'}
          </h1>
          <p className="text-xs text-slate-300">
            Unlock discounted wholesale bundle pricing, 0%-fee wallet checkout, and bulk SMS tools.
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Pill Switch */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-slate-200/75 border border-slate-200/80">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setSuccess(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                mode === 'login'
                  ? 'bg-white text-[#071B3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
                setSuccess(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                mode === 'register'
                  ? 'bg-white text-[#1677FF] shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Kwame Mensah"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-[#F3F6FA]/60"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                    WhatsApp / Phone Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="024 000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero bg-[#F3F6FA]/60"
                    required
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="agent@xpressdatagh.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-[#F3F6FA]/60"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wide text-slate-600 mb-1.5">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-[#F3F6FA]/60"
                required
              />
            </div>

            {error && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 text-xs font-medium text-[#16A34A]">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{success}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 shadow-md shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {mode === 'login' ? 'Signing In...' : 'Creating Account...'}
                </>
              ) : (
                <>
                  {mode === 'login' ? 'Sign In to Agent Portal' : 'Create Agent Account'}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="pt-2 text-center border-t border-slate-100">
            <Link
              href="/buy"
              className="text-xs font-semibold text-slate-500 hover:text-[#071B3A] transition-colors"
            >
              Continue as Retail Guest &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}