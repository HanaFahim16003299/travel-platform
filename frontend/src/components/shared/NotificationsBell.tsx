'use client';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/format-date';
import { Button } from '@/components/ui/Button';

export interface NotificationItem {
  _id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  referenceType?: string;
  referenceId?: string;
  createdAt: string;
}

interface NotificationsResponse {
  data: NotificationItem[];
  unreadCount: number;
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export function NotificationsBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<NotificationsResponse>('/notifications?limit=10');
      setItems(res.data ?? []);
      setUnreadCount(res.unreadCount ?? 0);
    } catch {
      // Unauthenticated guests simply see 0 / empty
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api<NotificationsResponse>('/notifications?limit=10')
      .then((res) => {
        if (!active) return;
        setItems(res.data ?? []);
        setUnreadCount(res.unreadCount ?? 0);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const markRead = async (id: string) => {
    try {
      await api(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' });
      setItems((prev) => prev.map((n) => (n._id === id ? { ...n, read: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await api('/notifications/read-all', { method: 'PATCH' });
      setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
    } catch {}
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) void loadNotifications();
        }}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-card text-gray-700 hover:bg-primary-50 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-primary-600"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="h-5 w-5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0h6Z"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger-600 px-1 text-[10px] font-bold text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-card border border-gray-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
            <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
            {unreadCount > 0 && (
              <Button variant="ghost" size="small" onClick={() => void markAllRead()}>
                Mark all read
              </Button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-500">Loading...</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-500">No notifications yet.</p>
            ) : (
              <ul className="divide-y divide-gray-100">
                {items.map((item) => (
                  <li key={item._id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!item.read) void markRead(item._id);
                      }}
                      className={`w-full px-4 py-3 text-left transition-colors hover:bg-gray-50 ${
                        item.read ? 'bg-white' : 'bg-primary-50/50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-medium text-gray-900">{item.title}</p>
                        {!item.read && (
                          <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-600" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-gray-600">{item.message}</p>
                      <p className="mt-1 text-[11px] text-muted-500">{formatDate(item.createdAt)}</p>
                    </button>
                    {item.referenceType === 'refund' && item.referenceId && (
                      <Link
                        className="block px-4 pb-3 text-sm text-primary-700 underline"
                        href={'/refunds/' + encodeURIComponent(item.referenceId)}
                        onClick={() => {
                          if (!item.read) void markRead(item._id);
                          setOpen(false);
                        }}
                      >
                        View refund details
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
