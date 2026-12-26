'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Upload,
  X,
  Store,
  Eye,
  EyeOff,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

const DAILY_ORDER_TIERS = ['10â€“25', '50', '100', '250+'] as const;
const GHANA_REGIONS = [
  'Greater Accra',
  'Ashanti',
  'Central',
  'Eastern',
  'Western',
  'Northern',
  'Volta',
  'Bono / Ahafo',
  'Upper East / West',
];

export function AgentAuthClient() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Personal & Auth
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Store Setup Fields
  const [storeName, setStoreName] = useState('');
  const [storeDescription, setStoreDescription] = useState('');
  const [storeLogo, setStoreLogo] = useState<string | null>(null);
  const [dailyOrdersTarget, setDailyOrdersTarget] = useState<string>('50');
  const [supportWhatsapp, setSupportWhatsapp] = useState('');
  const [momoPayout, setMomoPayout] = useState('');
  const [sameAsWhatsapp, setSameAsWhatsapp] = useState(true);
  const [region, setRegion] = useState('Greater Accra');

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleGoogleAuth() {
    setError(null);
    setSuccess(null);
    setGoogleLoading(true);
    try {
      const supabase = createClient();
      const { error: oauthErr } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=/agent/dashboard`,
        },
      });
      if (oauthErr) {
        setError(oauthErr.message);
        setGoogleLoading(false);
      }
    } catch {
      setError('Could not start Google sign-in. Check your Supabase Google OAuth settings.');
      setGoogleLoading(false);
    }
  }

  const previewSlug = useMemo(() => {
    const base = (storeName || fullName || 'kwesi-gyan-store')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    return `/${base || 'kwesi-gyan-store'}`;
  }, [storeName, fullName]);

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 2) {
      setError('Store logo must be under 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setStoreLogo(reader.result);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  }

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
        if (!fullName.trim() || !storeName.trim() || !supportWhatsapp.trim()) {
          setError('Please enter your full name, store name, and store WhatsApp number.');
          return;
        }

        const payoutNumber = sameAsWhatsapp
          ? supportWhatsapp.trim()
          : momoPayout.trim() || supportWhatsapp.trim();

        const storeProfile = {
          fullName: fullName.trim(),
          storeName: storeName.trim(),
          storeSlug: previewSlug,
          storeDescription:
            storeDescription.trim() ||
            'Fast & reliable MTN, Telecel & AirtelTigo data bundles 24/7.',
          storeLogo,
          dailyOrdersTarget,
          supportWhatsapp: supportWhatsapp.trim(),
          momoPayout: payoutNumber,
          region,
          email: email.trim(),
        };

        try {
          window.localStorage.setItem('xdg_agent_store_profile', JSON.stringify(storeProfile));
        } catch {
          // ignore localStorage quota errors for large logos
        }

        const { error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              phone: supportWhatsapp.trim(),
              store_name: storeName.trim(),
              store_slug: previewSlug,
              store_description: storeProfile.storeDescription,
              daily_orders_target: dailyOrdersTarget,
              support_whatsapp: supportWhatsapp.trim(),
              momo_payout: payoutNumber,
              region,
              role: 'agent',
            },
          },
        });
        if (signUpErr) {
          setError(signUpErr.message);
          return;
        }
        setSuccess('Agent store created! Check your email to confirm, then sign in.');
      }
    } catch {
      setError('Could not connect to authentication service. Check your Supabase keys in .env.local.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#F3F6FA] text-[#071B3A] px-4 py-8 sm:py-10 flex items-center justify-center">
      <div
        className={`w-full ${
          mode === 'register' ? 'max-w-xl' : 'max-w-md'
        } rounded-[28px] bg-white/95 backdrop-blur-2xl border border-slate-200/80 ring-1 ring-black/5 shadow-[0_24px_64px_rgba(7,27,58,0.12)] p-6 sm:p-8 space-y-6 animate-sheet-up transition-all duration-300`}
      >
        {/* Top Row */}
        <div className="flex items-center justify-between gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <Link
            href="/store"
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
            <div className="space-y-4">
              {/* Store Logo Upload (Optional) */}
              <div className="rounded-2xl bg-[#F3F6FA] border border-slate-200/90 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/80 flex items-center justify-center overflow-hidden shrink-0">
                    {storeLogo ? (
                      <Image
                        src={storeLogo}
                        alt="Store Logo Preview"
                        width={48}
                        height={48}
                        unoptimized
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Store className="w-5 h-5 text-[#1677FF]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#071B3A]">Store Logo (Optional)</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      PNG or JPG &bull; Shown on your agent storefront
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#071B3A] whitespace-nowrap transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#1677FF]" />
                    {storeLogo ? 'Change' : 'Upload'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {storeLogo && (
                    <button
                      type="button"
                      onClick={() => setStoreLogo(null)}
                      aria-label="Remove store logo"
                      className="p-1.5 rounded-full bg-white border border-slate-200 text-slate-500 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Owner Full Name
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
                    Store Name
                  </label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder="Kwesi Data Hub"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1 truncate slashed-zero">
                    Store link: xpressdatagh.com{previewSlug}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Store Description
                </label>
                <textarea
                  rows={2}
                  value={storeDescription}
                  onChange={(e) => setStoreDescription(e.target.value)}
                  placeholder="Fast & reliable MTN, Telecel & AirtelTigo data bundles 24/7."
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
                />
              </div>

              {/* Estimated Daily Orders */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                  Estimated Orders You Can Sell Per Day
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {DAILY_ORDER_TIERS.map((tierOpt) => {
                    const active = dailyOrdersTarget === tierOpt;
                    return (
                      <button
                        key={tierOpt}
                        type="button"
                        onClick={() => setDailyOrdersTarget(tierOpt)}
                        className={`py-2 px-2 rounded-xl border text-xs font-bold whitespace-nowrap transition-all slashed-zero ${
                          active
                            ? 'bg-[#071B3A] text-white border-[#071B3A] shadow-xs'
                            : 'bg-[#F3F6FA] text-slate-700 border-slate-200/90 hover:border-[#1677FF]/40'
                        }`}
                      >
                        {tierOpt} / day
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Store Support WhatsApp Number
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={supportWhatsapp}
                    onChange={(e) => setSupportWhatsapp(e.target.value)}
                    placeholder="024 000 0000"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm font-mono text-[#071B3A] placeholder:text-slate-400 slashed-zero"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Region / Location
                  </label>
                  <select
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A]"
                  >
                    {GHANA_REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sameAsWhatsapp}
                    onChange={(e) => setSameAsWhatsapp(e.target.checked)}
                    className="rounded border-slate-300 text-[#1677FF]"
                  />
                  Use Store WhatsApp number for MoMo profit payouts
                </label>
                {!sameAsWhatsapp && (
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={momoPayout}
                    onChange={(e) => setMomoPayout(e.target.value)}
                    placeholder="MoMo Payout Number (e.g. 055 000 0000)"
                    className="w-full px-4 py-3 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm font-mono text-[#071B3A] placeholder:text-slate-400 slashed-zero"
                  />
                )}
              </div>
            </div>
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
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                minLength={6}
                className="w-full px-4 py-3 pr-11 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-sm text-[#071B3A] placeholder:text-slate-400"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3.5 flex items-center justify-center text-slate-400 hover:text-[#071B3A] transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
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
          <button
            type="button"
            onClick={() => void handleGoogleAuth()}
            disabled={googleLoading || submitting}
            className="w-full py-3 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-[#071B3A] text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2.5 shadow-2xs transition-all active:scale-[0.98] disabled:opacity-60"
          >
            {googleLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#1677FF]" />
                Connecting to Google...
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Continue with Google
              </>
            )}
          </button>

          <div className="flex items-center gap-3">
            <span className="h-[1px] flex-1 bg-slate-200/80" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">or</span>
            <span className="h-[1px] flex-1 bg-slate-200/80" />
          </div>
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