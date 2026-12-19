'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, ChatSession, ChatMessage } from '@/api/features';
import { MessageSquare, Trash2, Calendar, Sparkles, ArrowRight } from 'lucide-react';
import Link from 'next/link';

export default function ChatHistoryPage() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSession, setActiveSession] = useState<ChatSession | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);

  const selectSession = async (session: ChatSession) => {
    setActiveSession(session);
    try {
      const res = await featuresApi.getSessionMessages(session.id);
      setMessages(res);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSessions = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getSessions();
      setSessions(res);
      if (res.length > 0 && !activeSession) {
        selectSession(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadSessions());
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm('Delete this conversation history?')) return;
    try {
      await featuresApi.deleteSession(id);
      setSessions(prev => prev.filter(s => s.id !== id));
      if (activeSession?.id === id) {
        setActiveSession(null);
        setMessages([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] gap-6 p-6">
      {/* Session List — Clay Cushion */}
      <div className="w-1/3 flex flex-col clay-cushion clay-shadow overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-[var(--dp-color-ink)]/10">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[var(--dp-color-surface-compare)] flex items-center justify-center text-[var(--dp-color-ink)]">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[var(--dp-color-ink)]">Chat Archive</h2>
              <p className="text-[11px] text-[var(--dp-color-ink-secondary)]">Syllabus Inquiries</p>
            </div>
          </div>
          <Link
            href="/dashboard"
            className="clay-btn text-xs px-3.5 py-1.5 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" /> New Ask
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto mt-4 space-y-2 pr-1">
          {loading && <p className="text-xs text-[var(--dp-color-ink-secondary)] p-3">Loading past discussions...</p>}
          {!loading && sessions.length === 0 && (
            <div className="text-center py-12 px-4 space-y-2">
              <div className="w-12 h-12 rounded-full bg-[var(--dp-color-surface-warm)] mx-auto flex items-center justify-center text-xl">
                💬
              </div>
              <p className="text-xs font-semibold text-[var(--dp-color-ink)]">No past inquiries found</p>
              <p className="text-[11px] text-[var(--dp-color-ink-secondary)]">Your physics questions will automatically be archived here.</p>
            </div>
          )}
          {sessions.map(s => {
            const isSelected = activeSession?.id === s.id;
            return (
              <div
                key={s.id}
                onClick={() => selectSession(s)}
                className={`p-3.5 rounded-2xl cursor-pointer transition-all flex items-center justify-between group ${
                  isSelected
                    ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] clay-shadow-sm font-semibold'
                    : 'bg-[var(--dp-color-ground)] hover:bg-[var(--dp-color-surface-compare)]/40 text-[var(--dp-color-ink)]'
                }`}
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-bold truncate">{s.title}</p>
                  <div className="flex items-center gap-2 text-[10px] opacity-75 mt-1">
                    <Calendar className="w-3 h-3" />
                    <span>{new Date(s.updated_at).toLocaleDateString()}</span>
                    <span>•</span>
                    <span>{s.message_count || 0} messages</span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleDelete(e, s.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-black/10 rounded-xl transition text-[var(--dp-color-ink)]"
                  title="Delete inquiry"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Messages View — Clay Cushion */}
      <div className="w-2/3 flex flex-col clay-cushion clay-shadow overflow-hidden">
        {activeSession ? (
          <>
            <div className="border-b border-[var(--dp-color-ink)]/10 pb-4 mb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)]">
                  Ground Physics Concept
                </span>
                <h3 className="text-base font-extrabold text-[var(--dp-color-ink)] mt-1.5">{activeSession.title}</h3>
              </div>
              <Link
                href={`/dashboard?sessionId=${activeSession.id}`}
                className="clay-btn text-xs px-3.5 py-1.5 flex items-center gap-1.5"
              >
                Resume in Workspace <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {messages.map(m => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-3xl p-4 text-xs leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] clay-shadow-sm font-medium'
                        : 'bg-[var(--dp-color-ground)] text-[var(--dp-color-ink)] border border-[var(--dp-color-ink)]/5'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.content}</p>
                    <span className="text-[9px] opacity-60 block mt-2 text-right">
                      {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-[var(--dp-color-surface-compare)] flex items-center justify-center text-2xl clay-shadow-sm">
              🔬
            </div>
            <h3 className="text-sm font-bold text-[var(--dp-color-ink)]">Select an Archived Session</h3>
            <p className="text-xs text-[var(--dp-color-ink-secondary)] max-w-sm">
              Review formulas, Socratic feedback, and step-by-step derivations from previous study questions.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
