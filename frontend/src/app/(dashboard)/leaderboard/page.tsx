'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, LeaderboardUser } from '@/api/features';
import { Trophy, Medal, Swords, Award, Sparkles } from 'lucide-react';
import Link from 'next/link';

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState<LeaderboardUser[]>([]);
  const [myRating, setMyRating] = useState<{ rank?: number; rating?: number; elo?: number; rank_tier?: string; rank_number?: number; wins?: number; losses?: number; xp?: number; tier?: string; streak?: number } | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [lRes, mRes] = await Promise.all([
        featuresApi.getLeaderboard(25),
        featuresApi.getMyRating(),
      ]);
      setLeaders(lRes);
      setMyRating(mRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadData());
    return () => cancelAnimationFrame(id);
  }, []);

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <div className="w-7 h-7 rounded-full bg-[var(--dp-color-surface-warm)] flex items-center justify-center text-sm font-black clay-shadow-sm">🥇</div>;
    if (rank === 2) return <div className="w-7 h-7 rounded-full bg-[var(--dp-color-surface-cool)] flex items-center justify-center text-sm font-black clay-shadow-sm">🥈</div>;
    if (rank === 3) return <div className="w-7 h-7 rounded-full bg-[var(--dp-color-accent)] flex items-center justify-center text-sm font-black clay-shadow-sm">🥉</div>;
    return <span className="text-xs font-mono font-bold text-[var(--dp-color-ink-secondary)]">#{rank}</span>;
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
            State Board Competitive Rankings
          </span>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
            Global Physics ELO Arena
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)]">Real-time synchronized competitive rankings calculated via 1v1 Battle outcomes</p>
        </div>
        <Link
          href="/battle"
          className="clay-btn text-xs px-4 py-2 flex items-center gap-2"
        >
          <Swords className="w-4 h-4" /> Enter 1v1 Battle
        </Link>
      </div>

      {/* User's Standing — Clay Cushion Accent */}
      {myRating && (
        <div className="clay-cushion clay-shadow flex items-center justify-between border-2 border-[var(--dp-color-accent)]/30">
          <div>
            <span className="text-[10px] text-[var(--dp-color-ink-secondary)] uppercase tracking-wider font-extrabold">Your Arena Profile</span>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-3xl font-black text-[var(--dp-color-ink)]">{myRating.elo} ELO</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)]">
                Tier: {myRating.rank_tier}
              </span>
            </div>
            <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">Ranked #{myRating.rank_number} globally</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-center clay-shadow-sm">
              <p className="text-[10px] uppercase font-bold text-[var(--dp-color-ink-secondary)]">Wins</p>
              <p className="text-base font-black text-[var(--dp-color-ink)]">{myRating.wins}</p>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-center clay-shadow-sm">
              <p className="text-[10px] uppercase font-bold text-[var(--dp-color-ink-secondary)]">Losses</p>
              <p className="text-base font-black text-[var(--dp-color-ink)]">{myRating.losses}</p>
            </div>
          </div>
        </div>
      )}

      {/* Table Container */}
      <div className="clay-cushion clay-shadow overflow-hidden p-0">
        <div className="grid grid-cols-12 px-6 py-3.5 border-b border-[var(--dp-color-ink)]/10 text-[11px] font-extrabold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider bg-[var(--dp-color-ground)]/40">
          <span className="col-span-2">Rank</span>
          <span className="col-span-5">Scholar</span>
          <span className="col-span-2 text-center">Division</span>
          <span className="col-span-3 text-right">ELO Rating</span>
        </div>

        <div className="divide-y divide-[var(--dp-color-ink)]/5">
          {loading && <p className="p-8 text-xs text-[var(--dp-color-ink-secondary)] text-center">Loading rankings...</p>}
          {!loading && leaders.length === 0 && (
            <div className="p-8 text-center text-xs text-[var(--dp-color-ink-secondary)]">
              No battle participants recorded yet. Be the first to win a 1v1 duel!
            </div>
          )}
          {leaders.map(l => (
            <div
              key={l.user_id}
              className="grid grid-cols-12 px-6 py-4 items-center hover:bg-[var(--dp-color-ground)]/50 transition"
            >
              <div className="col-span-2 flex items-center gap-2">
                {getRankBadge(l.rank_number)}
              </div>
              <div className="col-span-5 flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-[var(--dp-color-surface-compare)] text-[var(--dp-color-ink)] flex items-center justify-center font-bold text-xs clay-shadow-sm">
                  {l.full_name?.charAt(0) || 'S'}
                </div>
                <div>
                  <p className="text-xs font-bold text-[var(--dp-color-ink)]">{l.full_name}</p>
                  <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">@{l.username}</p>
                </div>
              </div>
              <div className="col-span-2 text-center">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
                  {l.rank_tier}
                </span>
              </div>
              <div className="col-span-3 text-right">
                <span className="text-sm font-black text-[var(--dp-color-ink)]">{l.elo}</span>
                <span className="text-[10px] text-[var(--dp-color-ink-secondary)] ml-1">pts</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
