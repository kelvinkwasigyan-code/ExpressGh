'use client';

import { useState } from 'react';
import { X, PhoneCall, CheckCircle2, AlertTriangle, Loader2, ArrowRight } from 'lucide-react';

interface VerifyNumberModalProps {
  open: boolean;
  onClose: () => void;
}

interface VerifyResponse {
  eligible: boolean;
  normalized: string;
  network: string | null;
  headline: string;
  message: string;
  tip: string;
}

export function VerifyNumberModal({ open, onClose }: VerifyNumberModalProps) {
  const [phone, setPhone] = useState('');
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);

  if (!open) return null;

  async function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!phone.trim()) {
      setError('Please enter a phone number.');
      return;
    }

    setChecking(true);
    try {
      const res = await fetch('/api/verify-number', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not complete check. Please try again.');
      } else {
        setResult(data as VerifyResponse);
      }
    } catch {
      setError('Could not complete check. Please try again.');
    } finally {
      setChecking(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/45 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-sm rounded-[28px] bg-white/95 backdrop-blur-2xl text-[#071B3A] shadow-[0_32px_80px_rgba(7,27,58,0.24)] ring-1 ring-black/5 p-6 sm:p-7 space-y-5 animate-sheet-up">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 p-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-[#071B3A] transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header */}
        <div className="space-y-2.5 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-[#1677FF]/10 text-[#1677FF] flex items-center justify-center">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <h2 id="verify-modal-title" className="font-extrabold text-xl tracking-tight text-[#071B3A]">
              Verify a Number
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
              Check if a Ghana line is ready for instant data delivery.
            </p>
          </div>
        </div>

        <form onSubmit={handleCheck} className="space-y-3.5">
          <div>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setResult(null);
                setError(null);
              }}
              placeholder="024 000 0000"
              className="w-full px-4 py-3.5 rounded-2xl bg-[#F3F6FA] border border-slate-200/90 text-base font-mono font-semibold text-[#071B3A] placeholder:text-slate-400 slashed-zero"
              required
            />
            <p className="text-[11px] font-medium text-slate-400 mt-2 text-center">
              Supports MTN &bull; Telecel &bull; AirtelTigo
            </p>
          </div>

          {checking && (
            <div className="space-y-1.5 py-1">
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-[#1677FF] rounded-full animate-vm-slide" />
              </div>
              <p className="text-xs text-slate-500 text-center">
                Checking line with network...
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-2xl bg-red-50 border border-red-200/80 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div
              className={`p-4 rounded-2xl border space-y-1.5 animate-tab-enter ${
                result.eligible
                  ? 'bg-[#16A34A]/10 border-[#16A34A]/25 text-[#071B3A]'
                  : 'bg-amber-50 border-amber-200/80 text-amber-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {result.eligible ? (
                  <CheckCircle2 className="w-5 h-5 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-bold">{result.headline}</p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {result.message}
                  </p>
                </div>
              </div>
              <p className="text-[11px] font-medium text-slate-500 pt-2 border-t border-black/10">
                {result.tip}
              </p>
            </div>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full py-3.5 px-5 rounded-full bg-[#071B3A] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center justify-center gap-2 shadow-md shadow-[#071B3A]/20 transition-all active:scale-[0.98]"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Checking...
              </>
            ) : (
              <>
                Check Number
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}