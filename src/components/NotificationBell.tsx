'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, ExternalLink, Package } from 'lucide-react';
import { BRAND_INFO } from '@/lib/store';

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  time: string;
  read: boolean;
  href?: string;
  type: 'channel' | 'promo' | 'order';
}

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-channel',
    title: 'Join EXPRESS DATAGH WhatsApp Channel',
    body: 'Get instant promo alerts and network speed updates.',
    time: 'Pinned',
    read: false,
    href: BRAND_INFO.whatsappChannelUrl,
    type: 'channel',
  },
  {
    id: 'notif-promo',
    title: 'Promo Prices Active',
    body: 'Discounted 90-Day MTN, Telecel & AirtelTigo bundles are live.',
    time: 'Today',
    read: false,
    type: 'promo',
  },
];

function getReadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem('xdg_notifications_read_ids');
    const arr: string[] = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem('xdg_notifications_read_ids', JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export function pushAppNotification(item: Omit<AppNotification, 'id' | 'read'>) {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem('xdg_notifications');
    const current: AppNotification[] = raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS;
    const next: AppNotification[] = [
      { ...item, id: `notif-${Date.now()}`, read: false },
      ...current,
    ].slice(0, 15);
    window.localStorage.setItem('xdg_notifications', JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('xdg:notify'));
  } catch {
    // ignore storage errors
  }
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function syncFromStorage() {
      try {
        const joined = window.localStorage.getItem('xdg_channel_joined') === '1';
        const readIds = getReadIds();
        const raw = window.localStorage.getItem('xdg_notifications');
        const base: AppNotification[] = raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS;
        const normalized = base.map((n) => ({
          ...n,
          read: Boolean(n.read || readIds.has(n.id)),
        }));
        const filtered = joined ? normalized.filter((n) => n.type !== 'channel') : normalized;
        setItems(filtered);
        setHydrated(true);
      } catch {
        setHydrated(true);
      }
    }

    const initTimer = setTimeout(syncFromStorage, 0);
    window.addEventListener('xdg:notify', syncFromStorage);
    window.addEventListener('xdg:channel-joined-changed', syncFromStorage);
    return () => {
      clearTimeout(initTimer);
      window.removeEventListener('xdg:notify', syncFromStorage);
      window.removeEventListener('xdg:channel-joined-changed', syncFromStorage);
    };
  }, []);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const unreadCount = hydrated ? items.filter((i) => !i.read).length : 0;

  function persistAllAsViewed(currentItems: AppNotification[]) {
    const readIds = getReadIds();
    currentItems.forEach((i) => readIds.add(i.id));
    saveReadIds(readIds);

    const next = currentItems.map((i) => ({ ...i, read: true }));
    setItems(next);
    try {
      const raw = window.localStorage.getItem('xdg_notifications');
      const base: AppNotification[] = raw ? JSON.parse(raw) : DEFAULT_NOTIFICATIONS;
      const updatedBase = base.map((b) => ({ ...b, read: Boolean(b.read || readIds.has(b.id)) }));
      window.localStorage.setItem('xdg_notifications', JSON.stringify(updatedBase));
    } catch {
      // ignore
    }
  }

  function handleToggleBell() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && items.some((i) => !i.read)) {
      persistAllAsViewed(items);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggleBell}
        aria-label="Notifications"
        title="Notifications"
        className="relative p-2 rounded-full border border-slate-200/80 bg-[#F3F6FA]/90 hover:bg-slate-200/70 text-[#071B3A] transition-all active:scale-[0.98]"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#1677FF] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed sm:absolute right-4 sm:right-0 top-16 sm:top-auto sm:mt-2.5 w-[calc(100vw-2rem)] sm:w-80 rounded-[24px] bg-white/95 backdrop-blur-2xl border border-slate-200/80 ring-1 ring-black/5 shadow-[0_24px_60px_rgba(7,27,58,0.18)] overflow-hidden z-50 animate-tab-enter">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
            <p className="text-sm font-extrabold text-[#071B3A]">Notifications</p>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => persistAllAsViewed(items)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1677FF] hover:underline whitespace-nowrap"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            ) : (
              <span className="text-[11px] font-medium text-slate-400">All caught up</span>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {items.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-slate-400">No notifications yet.</p>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className={`p-4 space-y-1 transition-colors ${
                    item.read ? 'bg-white' : 'bg-[#1677FF]/[0.04]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {item.type === 'order' && (
                        <Package className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                      )}
                      <p className={`text-xs truncate ${item.read ? 'font-semibold text-slate-700' : 'font-bold text-[#071B3A]'}`}>
                        {item.title}
                      </p>
                    </div>
                    <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap">
                      {item.time}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{item.body}</p>
                  {item.href && (
                    <div className="pt-1">
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#16A34A] hover:underline"
                      >
                        Open WhatsApp Channel
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}