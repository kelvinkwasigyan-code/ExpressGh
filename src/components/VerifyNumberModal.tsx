'use client';

import { useState } from 'react';
import { X, PhoneCall, CheckCircle2, AlertTriangle, Loader2 } from 'lucide-react';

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="verify-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-[26px] bg-white/95 backdrop-blur-xl text-[#071B3A] shadow-[0_24px_60px_rgba(7,27,58,0.28)] border border-slate-200/80 overflow-hidden animate-sheet-up">
        <div className="px-5 py-4 bg-[#071B3A] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#1677FF] flex items-center justify-center shrink-0">
              <PhoneCall className="w-4 h-4 text-[#00D9FF]" />
            </div>
            <div className="min-w-0">
              <h2 id="verify-modal-title" className="font-bold text-base truncate">
                Check Number
              </h2>
              <p className="text-[11px] text-slate-300">
                Verify network &amp; delivery readiness
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <form onSubmit={handleCheck} className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-600">
              Ghana Phone Number
            </label>
            <div className="flex gap-2">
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
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero bg-[#F3F6FA]/60"
                required
              />
              <button
                type="submit"
                disabled={checking}
                className="px-5 py-2.5 rounded-full bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-bold whitespace-nowrap flex items-center gap-1.5 shadow-sm shadow-[#1677FF]/25 transition-all active:scale-[0.98]"
              >
                {checking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Checking...
                  </>
                ) : (
                  'Check'
                )}
              </button>
            </div>
          </form>

          {checking && (
            <div className="space-y-1.5 py-1">
              <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full w-1/3 bg-[#00D9FF] rounded-full animate-vm-slide" />
              </div>
              <p className="text-xs text-slate-500 text-center">
                Confirming with delivery network...
              </p>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div
              className={`p-4 rounded-2xl border space-y-2 ${
                result.eligible
                  ? 'bg-[#16A34A]/10 border-[#16A34A]/30 text-[#071B3A]'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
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
                  <p className="text-xs text-slate-600 mt-0.5">{result.message}</p>
                </div>
              </div>
              <p className="text-xs font-medium text-slate-600 pt-2 border-t border-black/10">
                {result.tip}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}