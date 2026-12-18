'use client';

import { useState } from 'react';
import {
  Search,
  X,
  Phone,
  Hash,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RotateCcw,
  Download,
} from 'lucide-react';
import { formatGHS, generateReceiptHtml, type DataOrder } from '@/lib/store';

interface TrackOrderModalProps {
  open: boolean;
  onClose: () => void;
  initialReference?: string;
}

const STATUS_STYLE: Record<string, { label: string; classes: string }> = {
  DELIVERED: { label: 'DELIVERED', classes: 'bg-[#16A34A]/15 text-[#16A34A] border-[#16A34A]/30' },
  PROCESSING: { label: 'PROCESSING', classes: 'bg-[#1677FF]/15 text-[#1677FF] border-[#1677FF]/30' },
  'ON HOLD': { label: 'ON HOLD', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  REFUNDED: { label: 'REFUNDED', classes: 'bg-slate-200 text-slate-800 border-slate-300' },
};

export function downloadOrderReceipt(order: DataOrder) {
  const html = generateReceiptHtml(order);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ExpressDataGh-Receipt-${order.reference}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function TrackOrderModal({ open, onClose, initialReference = '' }: TrackOrderModalProps) {
  const [mode, setMode] = useState<'phone' | 'reference'>(initialReference ? 'reference' : 'phone');
  const [query, setQuery] = useState(initialReference);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<DataOrder[] | null>(null);
  const [refundingRef, setRefundingRef] = useState<string | null>(null);
  const [refundMessage, setRefundMessage] = useState<string | null>(null);

  if (!open) return null;

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Please enter a phone number or reference.');
      return;
    }

    setLoading(true);
    setError(null);
    setRefundMessage(null);
    setOrders(null);

    try {
      const param =
        mode === 'phone'
          ? `phone=${encodeURIComponent(trimmed)}`
          : `reference=${encodeURIComponent(trimmed)}`;
      const res = await fetch(`/api/orders/track?${param}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to track order. Please try again.');
      } else {
        setOrders(data.orders || []);
      }
    } catch {
      setError('Failed to track order. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRefund(reference: string) {
    setRefundingRef(reference);
    setRefundMessage(null);
    setError(null);
    try {
      const res = await fetch('/api/orders/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit your refund request. Please try again.');
      } else if (data.order) {
        setOrders((prev) =>
          prev ? prev.map((o) => (o.reference === reference ? data.order : o)) : prev
        );
        setRefundMessage(`Refund requested for ${reference} to your Mobile Money.`);
      }
    } catch {
      setError('Could not submit your refund request. Please try again.');
    } finally {
      setRefundingRef(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#071B3A]/75 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="track-modal-title"
    >
      <div className="w-full max-w-lg max-h-[90svh] flex flex-col rounded-2xl bg-white text-[#071B3A] shadow-2xl border border-slate-200 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 bg-[#071B3A] text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <Search className="w-5 h-5 text-[#00D9FF] shrink-0" />
            <h2 id="track-modal-title" className="font-bold text-base truncate">
              Track Order &amp; Download Receipt
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F3F6FA]">
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                mode === 'phone'
                  ? 'bg-[#071B3A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              <Phone className="w-4 h-4" />
              Phone Number
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('reference');
                setError(null);
              }}
              className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                mode === 'reference'
                  ? 'bg-[#071B3A] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#071B3A]'
              }`}
            >
              <Hash className="w-4 h-4" />
              Reference
            </button>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                mode === 'phone'
                  ? 'Enter phone number (e.g., 0241234567)'
                  : 'Enter order reference (e.g., XDG-...)'
              }
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono slashed-zero"
            />
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2.5 rounded-xl bg-[#1677FF] hover:bg-[#145DA0] disabled:opacity-60 text-white text-sm font-semibold whitespace-nowrap flex items-center gap-1.5 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Searching...
                </>
              ) : (
                'Search'
              )}
            </button>
          </form>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {refundMessage && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/30 text-xs font-medium text-[#16A34A]">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{refundMessage}</span>
            </div>
          )}

          {orders !== null && orders.length === 0 && (
            <div className="p-6 text-center rounded-xl bg-[#F3F6FA] border border-slate-200">
              <p className="text-sm font-semibold text-slate-700">No orders found</p>
              <p className="text-xs font-normal text-slate-500 mt-1">
                Try searching with 0241234567 or place an order first.
              </p>
            </div>
          )}

          {orders && orders.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Found {orders.length} {orders.length === 1 ? 'order' : 'orders'}
              </p>
              {orders.map((order) => {
                const st = STATUS_STYLE[order.status] || {
                  label: order.status,
                  classes: 'bg-slate-100 text-slate-700 border-slate-200',
                };
                const canRefund = order.status === 'PROCESSING' || order.status === 'ON HOLD';
                return (
                  <div
                    key={order.id}
                    className="p-4 rounded-xl border border-slate-200 bg-[#F3F6FA] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#071B3A] slashed-zero truncate">
                        {order.reference}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap ${st.classes}`}
                      >
                        {order.status === 'DELIVERED' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {st.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs font-medium text-slate-500">Product</p>
                        <p className="font-bold text-[#071B3A]">{order.bundleTitle}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-slate-500">Total Paid</p>
                        <p className="font-bold text-[#071B3A] tabular-nums slashed-zero">
                          {formatGHS(order.totalPaid)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-slate-500">Recipient</p>
                        <p className="font-mono font-semibold text-[#071B3A] slashed-zero">
                          {order.phone}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-slate-500">Method / Tier</p>
                        <p className="font-semibold text-[#071B3A] uppercase">
                          {order.method} &bull; {order.tier}
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => downloadOrderReceipt(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#071B3A] hover:bg-[#145DA0] text-white text-xs font-semibold whitespace-nowrap transition-colors"
                      >
                        <Download className="w-3.5 h-3.5 text-[#00D9FF]" />
                        Download Receipt
                      </button>

                      {canRefund && (
                        <button
                          type="button"
                          disabled={refundingRef === order.reference}
                          onClick={() => handleRefund(order.reference)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-semibold whitespace-nowrap transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          {refundingRef === order.reference ? 'Requesting...' : 'Request MoMo Refund'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}