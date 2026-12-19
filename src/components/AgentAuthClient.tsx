'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldCheck, ArrowRight, ArrowLeft, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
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
        setSuccess('Welcome back! Opening Seller Dashboard...');
        router.push('/agent/dashboard');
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
        setSuccess('Account created! Check your email to confirm, then sign in.');
      }
    } catch {
      setError('Could not connect to authentication service. Check your Supabase keys in .env.local.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] px-4 py-10 flex items-center justify-center">
      <div className="w-full max-w-md rounded-[28px] bg-white/95 backdrop-blur-2xl border border-slate-200/80 ring-1 ring-black/5 shadow-[0_24px_64px_rgba(7,27,58,0.12)] p-6 sm:p-8 space-y-6 animate-sheet-up">
        {/* Top Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <Link
            href="/buy"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3F6FA] hover:bg-slate-200/70 text-xs font-semibold text-[#071B3A] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Store
          </Link>
        </div>

        {/* Heading (Zero Repetition) */}
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-[#071B3A]">
            Agent Portal
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
            Access wholesale bundle pricing and 0%-fee wallet checkout.
          </p>
        </div>

        {/* Segmented Pill Switch */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-slate-200/75 border border-slate-200/80">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setSuccess(null);
            }}
            className={`py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
              mode === 'login'
                ? 'bg-white text-[#071B3A] shadow-xs'
                : 'text-slate-600 hover:text-[#071B3A]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setSuccess(null);
            }}
            className={`py-2 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 ${
              mode === 'register'
                ? 'bg-white text-[#1677FF] shadow-xs'
                : 'text-slate-600 hover:text-[#071B3A]'
            }`}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Kwesi Gyan"
                  className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  WhatsApp / Phone Number
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="024 000 0000"
                  className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm font-mono text-[#071B3A] placeholder:text-slate-400 slashed-zero"
                  required
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={6}
              className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
              required
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 border border-red-200/80 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-[#16A34A]/10 border border-[#16A34A]/25 text-xs font-medium text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-full bg-[#071B3A] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 shadow-md shadow-[#071B3A]/20 transition-all active:scale-[0.98]"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {mode === 'login' ? 'Signing In...' : 'Creating...'}
              </>
            ) : (
              <>
                {mode === 'login' ? 'Continue' : 'Create Account'}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Already signed in?</span>
          <Link
            href="/agent/dashboard"
            className="font-bold text-[#1677FF] hover:text-[#145DA0] inline-flex items-center gap-1 whitespace-nowrap"
          >
            Open Seller Dashboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}