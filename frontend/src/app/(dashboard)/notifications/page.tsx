'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, NotificationItem } from '@/api/features';
import { Bell, CheckCheck, Clock, ExternalLink, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getNotifications();
      setNotifications(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadNotifications());
    return () => cancelAnimationFrame(id);
  }, []);

  const handleMarkRead = async (id: string) => {
    try {
      await featuresApi.markRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await featuresApi.markAllRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center gap-2">
            <Bell className="w-6 h-6 text-indigo-500" /> Notifications & Alerts
          </h1>
          <p className="text-sm text-gray-500">Live updates, battle challenges, and homework alerts</p>
        </div>
        <button
          onClick={handleMarkAllRead}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--dp-color-surface)] border border-[var(--dp-color-accent)]/20 hover:bg-[var(--dp-color-accent)]/10 text-[var(--dp-color-ink)] transition"
        >
          <CheckCheck className="w-4 h-4 text-emerald-500" /> Mark All as Read
        </button>
      </div>

      <div className="space-y-3">
        {loading && <p className="text-sm text-gray-400 p-4">Loading notifications...</p>}
        {!loading && notifications.length === 0 && (
          <div className="p-8 text-center rounded-2xl bg-[var(--dp-color-surface)] border border-[var(--dp-color-accent)]/20">
            <ShieldCheck className="w-12 h-12 mx-auto text-emerald-500/50 mb-2" />
            <p className="text-sm text-gray-400">All caught up! No unread notifications.</p>
          </div>
        )}

        {notifications.map(n => (
          <div
            key={n.id}
            onClick={() => !n.is_read && handleMarkRead(n.id)}
            className={`p-4 rounded-2xl border transition flex items-start justify-between cursor-pointer ${
              n.is_read
                ? 'bg-[var(--dp-color-surface)] border-[var(--dp-color-accent)]/15 opacity-75'
                : 'bg-indigo-600/5 border-indigo-500/30 shadow-sm'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${n.is_read ? 'bg-transparent' : 'bg-indigo-500'}`} />
                <h4 className="text-sm font-semibold text-[var(--dp-color-ink)]">{n.title}</h4>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-[var(--dp-color-accent)]/20 text-gray-400">
                  {n.category}
                </span>
              </div>
              <p className="text-sm text-gray-500">{n.message}</p>
              <div className="flex items-center gap-1 text-[11px] text-gray-400 pt-1">
                <Clock className="w-3 h-3" />
                {new Date(n.created_at).toLocaleString()}
              </div>
            </div>

            {n.link && (
              <Link
                href={n.link}
                className="p-2 hover:bg-[var(--dp-color-accent)]/20 rounded-lg text-indigo-400 transition"
              >
                <ExternalLink className="w-4 h-4" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
