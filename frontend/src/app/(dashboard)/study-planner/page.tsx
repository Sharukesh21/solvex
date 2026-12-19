'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, StudyPlan } from '@/api/features';
import { CalendarDays, CheckCircle2, Circle, Sparkles, Clock, Target, PlayCircle, BookOpen, Layers } from 'lucide-react';
import Link from 'next/link';

export default function StudyPlannerPage() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [targetExam, setTargetExam] = useState('TN_BOARD_12');
  const [totalDays, setTotalDays] = useState('14');
  const [dailyMinutes, setDailyMinutes] = useState('60');
  const [filterType, setFilterType] = useState<'all' | 'pending' | 'completed'>('all');

  const loadPlan = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getActivePlan();
      setPlan(res);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadPlan());
    return () => cancelAnimationFrame(id);
  }, []);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      const days = parseInt(totalDays, 10) || 14;
      const mins = parseInt(dailyMinutes, 10) || 60;
      const res = await featuresApi.generatePlan(targetExam, days, mins);
      setPlan(res);
    } catch (err) {
      console.error(err);
    } finally {
      setGenerating(false);
    }
  };

  const handleToggle = async (taskId: string) => {
    setPlan(prev => {
      if (!prev) return null;
      return {
        ...prev,
        tasks: prev.tasks.map(t =>
          t.id === taskId ? { ...t, is_completed: !t.is_completed } : t
        ),
      };
    });
    try {
      await featuresApi.toggleTask(taskId);
    } catch (err) {
      console.error(err);
      setPlan(prev => {
        if (!prev) return null;
        return {
          ...prev,
          tasks: prev.tasks.map(t =>
            t.id === taskId ? { ...t, is_completed: !t.is_completed } : t
          ),
        };
      });
    }
  };

  const filteredTasks = plan?.tasks.filter(t => {
    if (filterType === 'pending') return !t.is_completed;
    if (filterType === 'completed') return t.is_completed;
    return true;
  }) || [];

  const completedCount = plan?.tasks.filter(t => t.is_completed).length || 0;
  const totalCount = plan?.tasks.length || 0;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-compare)] text-[var(--dp-color-ink)]">
            AI Syllabus Pacing &amp; Adaptive Sprints
          </span>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
            <CalendarDays className="w-6 h-6" /> AI Physics Study Planner
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)]">Tailored syllabus revision sprints adapting automatically to your weak chapters</p>
        </div>

        {/* Customization Controls: Exam, Sprint Duration (7, 14, 30, 45, 60 Days), Daily Minutes */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <select
            value={targetExam}
            onChange={e => setTargetExam(e.target.value)}
            className="px-3 py-2 rounded-2xl bg-[var(--dp-color-surface)] border border-[var(--dp-color-ink)]/10 text-xs font-bold text-[var(--dp-color-ink)] clay-shadow-sm focus:outline-none"
            title="Select Syllabus / Board"
          >
            <option value="TN_BOARD_12">TN State Board 12th</option>
            <option value="TN_BOARD_11">TN State Board 11th</option>
            <option value="TN_BOARD_10">TN SSLC 10th</option>
            <option value="NEET_UG">NEET UG Physics</option>
            <option value="JEE_MAIN">JEE Main Physics</option>
          </select>

          <select
            value={totalDays}
            onChange={e => setTotalDays(e.target.value)}
            className="px-3 py-2 rounded-2xl bg-[var(--dp-color-surface)] border border-[var(--dp-color-ink)]/10 text-xs font-bold text-[var(--dp-color-ink)] clay-shadow-sm focus:outline-none"
            title="Sprint Duration"
          >
            <option value="7">7-Day Crash Sprint</option>
            <option value="14">14-Day Rapid Review</option>
            <option value="30">30-Day Complete Board</option>
            <option value="45">45-Day In-Depth Mastery</option>
            <option value="60">60-Day Centum Target</option>
          </select>

          <select
            value={dailyMinutes}
            onChange={e => setDailyMinutes(e.target.value)}
            className="px-3 py-2 rounded-2xl bg-[var(--dp-color-surface)] border border-[var(--dp-color-ink)]/10 text-xs font-bold text-[var(--dp-color-ink)] clay-shadow-sm focus:outline-none"
            title="Daily Target Study Time"
          >
            <option value="30">30 Mins / Day</option>
            <option value="45">45 Mins / Day</option>
            <option value="60">60 Mins / Day</option>
            <option value="90">90 Mins / Day</option>
            <option value="120">120 Mins / Day</option>
          </select>

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="clay-btn text-xs px-4 py-2 flex items-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> {generating ? 'Assembling…' : 'Generate Sprint'}
          </button>
        </div>
      </div>

      {/* Plan Progress Card — Clay Cushion */}
      {plan && (
        <div className="clay-cushion clay-shadow p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                  Active Sprint
                </span>
                <span className="text-xs font-bold text-[var(--dp-color-ink)]">{plan.target_exam.replace(/_/g, ' ')}</span>
              </div>
              <h2 className="text-base font-extrabold text-[var(--dp-color-ink)] mt-1">{plan.title}</h2>
              <p className="text-[11px] text-[var(--dp-color-ink-secondary)]">
                Active Window: {plan.start_date} to {plan.end_date} • {plan.tasks.length} Consecutive Days
              </p>
            </div>
            <div className="text-right">
              <span className="text-3xl font-black text-[var(--dp-color-ink)]">
                {completedCount} <span className="text-sm font-bold opacity-60">/ {totalCount}</span>
              </span>
              <p className="text-[10px] text-[var(--dp-color-ink-secondary)] uppercase font-extrabold tracking-wider mt-0.5">
                {progressPercent}% Tasks Finished
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2.5 rounded-full bg-[var(--dp-color-ground)] overflow-hidden clay-shadow-sm">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Task Filters */}
          <div className="flex items-center justify-between pt-1 border-t border-[var(--dp-color-ink)]/10 text-xs">
            <div className="flex gap-2">
              <button
                onClick={() => setFilterType('all')}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                  filterType === 'all' ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]' : 'text-[var(--dp-color-ink-secondary)]'
                }`}
              >
                All Tasks ({totalCount})
              </button>
              <button
                onClick={() => setFilterType('pending')}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                  filterType === 'pending' ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]' : 'text-[var(--dp-color-ink-secondary)]'
                }`}
              >
                Pending ({totalCount - completedCount})
              </button>
              <button
                onClick={() => setFilterType('completed')}
                className={`px-3 py-1 rounded-xl text-[11px] font-bold transition ${
                  filterType === 'completed' ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]' : 'text-[var(--dp-color-ink-secondary)]'
                }`}
              >
                Completed ({completedCount})
              </button>
            </div>

            <div className="text-[10px] text-[var(--dp-color-ink-secondary)] font-semibold flex items-center gap-1">
              <span>💡 Click task row or checkbox to toggle completion</span>
            </div>
          </div>
        </div>
      )}

      {/* Tasks List */}
      <div className="space-y-3">
        {loading && <p className="p-8 text-center text-xs text-[var(--dp-color-ink-secondary)]">Loading revision schedule...</p>}
        
        {!loading && filteredTasks.length === 0 && (
          <div className="p-8 text-center clay-cushion clay-shadow space-y-2">
            <p className="text-xs font-bold text-[var(--dp-color-ink)]">No tasks match this filter</p>
            <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">Click Generate Sprint above to build a custom revision schedule.</p>
          </div>
        )}

        {filteredTasks.map(t => (
          <div
            key={t.id}
            onClick={() => handleToggle(t.id)}
            className={`p-4 rounded-3xl transition-all flex items-center justify-between cursor-pointer border ${
              t.is_completed
                ? 'bg-emerald-500/10 border-emerald-500/30 opacity-75'
                : 'clay-cushion clay-shadow hover:scale-[1.01] border-transparent'
            }`}
          >
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); handleToggle(t.id); }}
                className="text-[var(--dp-color-ink)] focus:outline-none"
              >
                {t.is_completed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Circle className="w-5 h-5 opacity-40 hover:opacity-80" />
                )}
              </button>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                    Day {t.day_number}
                  </span>
                  <span className="text-xs font-bold text-[var(--dp-color-ink)]">{t.chapter_name}</span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)] uppercase">
                    {t.task_type.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">{t.topic_description}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="text-[11px] text-[var(--dp-color-ink-secondary)] font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> ~{t.estimated_minutes}m
              </div>

              {/* Direct Practice Link - targeted clear prompt for ChatGPT/Gemini engine */}
              <Link
                href={`/dashboard?prompt=${encodeURIComponent(
                  (() => {
                    const topic = t.topic_description.replace(/\(Board Marks:.*?\)/gi, '').trim();
                    const type = (t.task_type || 'study').toLowerCase();
                    if (type.includes('mcq') || type.includes('practice')) {
                      return `Give me 5 NEET/JEE style MCQ practice questions (with 4 options A, B, C, D and solutions) on ${topic} in ${t.chapter_name}.`;
                    }
                    if (type.includes('revision')) {
                      return `Give me a quick revision summary, key formulas, and common mistakes for ${topic} in ${t.chapter_name}.`;
                    }
                    return `Explain ${topic} in ${t.chapter_name} with formulas, derivations, and board exam examples.`;
                  })()
                )}`}
                onClick={(e) => e.stopPropagation()}
                className="p-1.5 rounded-xl hover:bg-[var(--dp-color-surface-compare)] text-[var(--dp-color-ink-secondary)] hover:text-[var(--dp-color-ink)] transition"
                title="Ask AI Tutor to teach this topic"
              >
                <BookOpen className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
