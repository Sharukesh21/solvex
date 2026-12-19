'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { featuresApi, ChatSession } from '@/api/features';
import { MessageSquare, Trash2, Plus, Clock, ChevronRight } from 'lucide-react';

interface ChatHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (prompt: string) => void;
  onNewChat: () => void;
}

export function ChatHistoryDrawer({ isOpen, onClose, onSelectPrompt, onNewChat }: ChatHistoryDrawerProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getSessions();
      setSessions(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const id = requestAnimationFrame(() => loadSessions());
    return () => cancelAnimationFrame(id);
  }, [isOpen]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    try {
      await featuresApi.deleteSession(id);
      setSessions((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-80 max-w-full bg-white h-full shadow-2xl flex flex-col z-10 border-r border-gray-200 animate-in slide-in-from-left duration-200">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-stone-50/60">
          <div className="flex items-center gap-2">
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-800">
              <MessageSquare className="w-4 h-4" />
            </span>
            <span className="font-bold text-sm text-gray-900">Past Conversations</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-700 rounded-md text-xs font-bold"
          >
            ✕
          </button>
        </div>

        {/* New Session Button */}
        <div className="p-3">
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full py-2 px-3 rounded-xl bg-gray-900 text-white hover:bg-gray-800 text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat Session</span>
          </button>
        </div>

        {/* Sessions List */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
          {loading && (
            <p className="p-4 text-center text-xs text-gray-400">Loading archives...</p>
          )}

          {!loading && sessions.length === 0 && (
            <div className="p-6 text-center text-xs text-gray-400">
              <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
              <p>No past chat sessions yet.</p>
              <p className="text-[11px] mt-1">Ask questions to start archiving.</p>
            </div>
          )}

          {sessions.map((s) => (
            <div
              key={s.id}
              onClick={() => {
                onClose();
                router.push(`/dashboard?sessionId=${s.id}`);
              }}
              className="p-3 rounded-xl border border-gray-100 hover:border-emerald-300 hover:bg-emerald-50/40 cursor-pointer transition group flex items-center justify-between"
            >
              <div className="flex-1 min-w-0 pr-2">
                <p className="text-xs font-bold text-gray-800 truncate group-hover:text-emerald-900">
                  {s.title}
                </p>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {((s as ChatSession & { mode?: string }).mode || 'learn').toUpperCase()} · {s.created_at ? new Date(s.created_at).toLocaleDateString() : 'Recent'}
                </p>
              </div>

              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, s.id)}
                  className="p-1 rounded text-gray-400 hover:text-rose-600 hover:bg-rose-50"
                  title="Delete chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
