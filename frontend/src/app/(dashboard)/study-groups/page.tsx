'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, StudyGroupItem, GroupMessageItem } from '@/api/features';
import { useAuthStore } from '@/store/authStore';
import { Users, Plus, Send, Bot, Sparkles, Hash } from 'lucide-react';

export default function StudyGroupsPage() {
  const [groups, setGroups] = useState<StudyGroupItem[]>([]);
  const [activeGroup, setActiveGroup] = useState<StudyGroupItem | null>(null);
  const [messages, setMessages] = useState<GroupMessageItem[]>([]);
  const [content, setContent] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const { user } = useAuthStore();

  const selectGroup = async (group: StudyGroupItem) => {
    setActiveGroup(group);
    try {
      const res = await featuresApi.getGroupMessages(group.id);
      setMessages(res);
    } catch (err) {
      console.error(err);
    }
  };

  const loadGroups = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getMyGroups();
      setGroups(res);
      if (res.length > 0 && !activeGroup) {
        selectGroup(res[0]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadGroups());
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !activeGroup || sending) return;

    const messageText = content.trim();
    setSending(true);
    setSendError(null);

    // Optimistic update — show message immediately in the UI
    const tempId = `temp_${Date.now()}`;
    const optimisticMsg: GroupMessageItem = {
      id: tempId,
      group_id: activeGroup.id,
      sender_name: user?.full_name || user?.username || 'You',
      content: messageText,
      is_ai: false,
      created_at: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimisticMsg]);
    setContent('');

    try {
      await featuresApi.sendGroupMessage(activeGroup.id, messageText);
      // Refresh to get real message ID and any AI response
      const mRes = await featuresApi.getGroupMessages(activeGroup.id);
      setMessages(mRes);
    } catch (err: unknown) {
      // Roll back optimistic update on failure
      setMessages(prev => prev.filter(m => m.id !== tempId));
      setContent(messageText);
      const errMsg = err instanceof Error ? err.message : 'Failed to send message. Please try again.';
      setSendError(errMsg);
      console.error('Send message error:', err);
    } finally {
      setSending(false);
    }
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    try {
      const res = await featuresApi.createGroup(newGroupName);
      setGroups(prev => [...prev, res]);
      selectGroup(res);
      setNewGroupName('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    try {
      await featuresApi.joinGroup(inviteCode.trim());
      setInviteCode('');
      loadGroups();
    } catch (err) {
      alert('Invalid group invitation code');
    }
  };

  return (
    <div className="flex h-[calc(100vh-5.5rem)] gap-6 p-6">
      {/* Sidebar: Groups — Clay Cushion */}
      <div className="w-1/3 flex flex-col clay-cushion clay-shadow overflow-hidden">
        <div className="pb-4 border-b border-[var(--dp-color-ink)]/10 space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-2xl bg-[var(--dp-color-surface-warm)] flex items-center justify-center text-[var(--dp-color-ink)]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[var(--dp-color-ink)]">Study Squads</h2>
              <p className="text-[11px] text-[var(--dp-color-ink-secondary)]">Peer Collaboration & @AI</p>
            </div>
          </div>

          {/* Join / Create Forms */}
          <form onSubmit={handleJoin} className="flex gap-2">
            <input
              type="text"
              placeholder="Code (e.g. PHYS-A1B2)"
              value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-semibold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            />
            <button type="submit" className="clay-btn text-xs px-3.5 py-1.5 flex-shrink-0">
              Join
            </button>
          </form>

          <form onSubmit={handleCreateGroup} className="flex gap-2">
            <input
              type="text"
              placeholder="New Squad Name..."
              value={newGroupName}
              onChange={e => setNewGroupName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-semibold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            />
            <button type="submit" className="clay-btn text-xs px-3.5 py-1.5 flex-shrink-0">
              Create
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto mt-3 space-y-2 pr-1">
          {groups.length === 0 && !loading && (
            <p className="text-xs text-[var(--dp-color-ink-secondary)] text-center py-8">
              No study squads joined yet. Create or enter a squad code to study together!
            </p>
          )}
          {groups.map(g => {
            const isSelected = activeGroup?.id === g.id;
            return (
              <div
                key={g.id}
                onClick={() => selectGroup(g)}
                className={`p-3.5 rounded-2xl cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] clay-shadow-sm font-semibold'
                    : 'bg-[var(--dp-color-ground)] hover:bg-[var(--dp-color-surface-compare)]/40 text-[var(--dp-color-ink)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">{g.name}</p>
                  <span className="text-[9px] font-mono font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface)] clay-shadow-sm">
                    {g.invite_code}
                  </span>
                </div>
                <span className="text-[10px] text-[var(--dp-color-ink-secondary)] mt-1 block">{g.member_count} Members</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main: Chat View — Clay Cushion */}
      <div className="w-2/3 flex flex-col clay-cushion clay-shadow overflow-hidden">
        {activeGroup ? (
          <>
            <div className="border-b border-[var(--dp-color-ink)]/10 pb-4 mb-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)]">
                  Code: {activeGroup.invite_code}
                </span>
                <h3 className="text-base font-extrabold text-[var(--dp-color-ink)] mt-1">{activeGroup.name}</h3>
                <p className="text-[11px] text-[var(--dp-color-ink-secondary)]">Tip: Type @AI to get instant physics reasoning from the tutor bot</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-2">
              {messages.map(m => (
                <div key={m.id} className={`flex ${m.is_ai ? 'justify-center' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-3xl p-3.5 text-xs leading-relaxed ${
                      m.is_ai
                        ? 'bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)] clay-shadow-sm font-bold border border-[var(--dp-color-ink)]/10'
                        : 'bg-[var(--dp-color-ground)] text-[var(--dp-color-ink)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[10px] font-extrabold text-[var(--dp-color-ink-secondary)] mb-1">
                      {m.is_ai && <Bot className="w-3.5 h-3.5 text-[var(--dp-color-ink)]" />}
                      <span>{m.sender_name}</span>
                    </div>
                    <p className="whitespace-pre-wrap">{m.content}</p>
                  </div>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="mt-4 flex flex-col gap-2 pt-3 border-t border-[var(--dp-color-ink)]/10">
              {sendError && (
                <p className="text-xs text-red-600 font-semibold px-1">⚠️ {sendError}</p>
              )}
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Message your squad or ask '@AI explain Lenz Law'..."
                  value={content}
                  onChange={e => { setContent(e.target.value); setSendError(null); }}
                  disabled={sending}
                  className="flex-1 px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-semibold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm disabled:opacity-50"
                />
                <button
                  type="submit"
                  disabled={sending || !content.trim()}
                  className="clay-btn text-xs px-4 py-2 flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {sending ? (
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin inline-block" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  {sending ? 'Sending…' : 'Send'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-3">
            <div className="w-16 h-16 rounded-3xl bg-[var(--dp-color-surface-compare)] flex items-center justify-center text-2xl clay-shadow-sm">
              👥
            </div>
            <h3 className="text-sm font-bold text-[var(--dp-color-ink)]">Join or Create a Study Squad</h3>
            <p className="text-xs text-[var(--dp-color-ink-secondary)] max-w-sm">
              Collaborate in real-time with classmates and summon the AI Physics Mentor right in the chat with @AI.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
