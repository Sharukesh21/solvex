'use client';

import React from 'react';
import { CheckCircle2, Sparkles, BookOpen, ShieldCheck, Zap } from 'lucide-react';
import Link from 'next/link';

export default function SubscriptionPage() {
  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <span className="text-[10px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)] inline-block">
          Open Education Initiative
        </span>
        <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center justify-center gap-2">
          <Sparkles className="w-6 h-6 text-amber-500" />
          100% Free &amp; Unrestricted Access
        </h1>
        <p className="text-xs text-[var(--dp-color-ink-secondary)] max-w-lg mx-auto">
          The EV AI Physics Intelligence Platform is completely open and free for all Tamil Nadu State Board &amp; NEET/JEE students and teachers. No subscriptions, no payments, and no paywalls.
        </p>
      </div>

      {/* Hero Badge */}
      <div className="clay-cushion clay-shadow p-8 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-3xl flex items-center justify-center text-3xl bg-[var(--dp-color-accent)] shadow-inner">
          🎓
        </div>
        <div>
          <h2 className="text-lg font-black text-[var(--dp-color-ink)]">
            Centum Lifetime Academic Tier Activated
          </h2>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">
            All educational engines, exam blueprint generators, AI rubrics, and 1v1 quiz battles are unlocked unconditionally.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-left">
          <div className="p-4 rounded-2xl bg-[var(--dp-color-ground)] clay-shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--dp-color-ink)]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Unlimited Exam Blueprint Papers</span>
            </div>
            <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">
              Generate infinite 70-mark Tamil Nadu Board physics papers with instant PDF downloads.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--dp-color-ground)] clay-shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--dp-color-ink)]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Full AI Vision Grading</span>
            </div>
            <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">
              Upload multi-page handwritten answers for automatic rubric marking and feedback.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--dp-color-ground)] clay-shadow-sm space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--dp-color-ink)]">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>Real-Time Arena &amp; Labs</span>
            </div>
            <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">
              Participate in 1v1 quiz battles, live classroom polling, and interactive 2D simulations.
            </p>
          </div>
        </div>

        <div className="pt-4 flex justify-center">
          <Link
            href="/dashboard"
            className="clay-btn text-xs px-6 py-2.5 flex items-center gap-2 font-bold"
          >
            <Zap className="w-4 h-4" /> Go to AI Study Workspace
          </Link>
        </div>
      </div>
    </div>
  );
}
