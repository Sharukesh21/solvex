'use client';

import { useState } from 'react';
import { useRequireRole } from '@/hooks/useRequireRole';
import Link from 'next/link';

interface StudentRoster {
  id: string;
  name: string;
  class: number;
  overallMastery: number;
  streakDays: number;
  weakConcept: string;
  lastActive: string;
}

interface Assignment {
  id: string;
  title: string;
  targetClass: number;
  dueDate: string;
  submittedCount: number;
  totalStudents: number;
  status: 'active' | 'grading' | 'closed';
}

export default function TeacherDashboard() {
  const { user } = useRequireRole(['teacher', 'TEACHER', 'admin', 'ADMIN']);

  const [activeTab, setActiveTab] = useState<'analytics' | 'assignments' | 'misconceptions'>('analytics');
  const [selectedClass, setSelectedClass] = useState<number>(10);

  const [students] = useState<StudentRoster[]>([
    { id: 'st-1', name: 'Kavitha R.', class: 10, overallMastery: 88, streakDays: 14, weakConcept: "Snell's Law of Refraction", lastActive: '2h ago' },
    { id: 'st-2', name: 'Manoj Kumar', class: 10, overallMastery: 72, streakDays: 5, weakConcept: "Parallel vs Series Resistors", lastActive: '5h ago' },
    { id: 'st-3', name: 'Priya Dharshini', class: 10, overallMastery: 94, streakDays: 21, weakConcept: "Joule's Law Heating Calculations", lastActive: '1d ago' },
    { id: 'st-4', name: 'Siddharth V.', class: 10, overallMastery: 65, streakDays: 2, weakConcept: "Magnetic Field Right-Hand Thumb Rule", lastActive: '30m ago' },
    { id: 'st-5', name: 'Ananya S.', class: 12, overallMastery: 81, streakDays: 9, weakConcept: "Wheatstone Bridge Null Deflection", lastActive: '3h ago' },
  ]);

  const [assignments, setAssignments] = useState<Assignment[]>([
    { id: 'as-1', title: 'Unit 4 Electricity: Resistor Combinations Numerical Set', targetClass: 10, dueDate: 'Tomorrow, 11:59 PM', submittedCount: 34, totalStudents: 42, status: 'active' },
    { id: 'as-2', title: 'Optics Ray Diagram & Mirror Formula Derivations', targetClass: 10, dueDate: 'Nov 3, 2026', submittedCount: 42, totalStudents: 42, status: 'grading' },
    { id: 'as-3', title: 'Electrostatics Coulomb Vector & Gauss Theorem Challenge', targetClass: 12, dueDate: 'Nov 5, 2026', submittedCount: 18, totalStudents: 38, status: 'active' },
  ]);

  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('');

  const handleCreateAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const newAs: Assignment = {
      id: `as-${Date.now()}`,
      title: newTitle,
      targetClass: selectedClass,
      dueDate: newDueDate || 'Due in 3 days',
      submittedCount: 0,
      totalStudents: 40,
      status: 'active',
    };
    setAssignments([newAs, ...assignments]);
    setNewTitle('');
    setNewDueDate('');
  };

  if (!user) return null;

  return (
    <div className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-2xl astra-glass p-6 md:p-8 border border-white/[0.08] shadow-xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 text-[10px] font-mono uppercase tracking-wider mb-2 border border-purple-500/25">
            Faculty Command Center · SOLVEX
          </div>
          <h1 className="text-xl md:text-2xl font-black text-white tracking-tight">
            Faculty Portal — {user.full_name || 'Academic Instructor'}
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Diagnostic analytics, syllabus progress, and AI-detected student misconceptions.
          </p>
        </div>

        {/* Class Filter */}
        <div className="flex items-center gap-1.5 bg-[#120a2e]/60 p-1.5 rounded-xl border border-white/[0.06]">
          {[9, 10, 11, 12].map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                selectedClass === cls
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              Class {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/[0.06] pb-3">
        {[
          { id: 'analytics', label: '📊 Student Diagnostic Roster' },
          { id: 'assignments', label: '📝 Homework & Assignments' },
          { id: 'misconceptions', label: '🧠 AI Misconception Heatmap' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-purple-600/30 text-white border border-purple-400/40 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Roster & Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top Quick Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="astra-card rounded-xl p-4 space-y-1 border border-white/[0.06]">
              <p className="text-[10px] font-mono uppercase text-slate-400">Class Average Mastery</p>
              <p className="text-2xl font-black text-purple-400">79.8%</p>
              <p className="text-xs text-slate-500">↑ 4.2% from last week</p>
            </div>
            <div className="astra-card rounded-xl p-4 space-y-1 border border-white/[0.06]">
              <p className="text-[10px] font-mono uppercase text-slate-400">Active Daily Students</p>
              <p className="text-2xl font-black text-cyan-400">38 / 42</p>
              <p className="text-xs text-slate-500">90.4% participation rate</p>
            </div>
            <div className="astra-card rounded-xl p-4 space-y-1 border border-white/[0.06]">
              <p className="text-[10px] font-mono uppercase text-slate-400">Top Weakness Detected</p>
              <p className="text-sm font-bold text-amber-300 truncate">Snell's Law Sin(i)/Sin(r)</p>
              <p className="text-xs text-slate-500">14 students struggled in quiz</p>
            </div>
            <div className="astra-card rounded-xl p-4 space-y-1 border border-white/[0.06]">
              <p className="text-[10px] font-mono uppercase text-slate-400">Lab Experiments Logged</p>
              <p className="text-2xl font-black text-indigo-400">128</p>
              <p className="text-xs text-slate-500">Ohm's Law & Pendulum Labs</p>
            </div>
          </div>

          {/* Student Roster Table */}
          <div className="astra-card rounded-xl border border-white/[0.06] overflow-hidden shadow-xl">
            <div className="px-6 py-4 border-b border-white/[0.06] flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono">
                Enrolled Students — Class {selectedClass}
              </h3>
              <span className="text-xs text-slate-400 font-mono">Live Sync</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/[0.02] text-slate-400 uppercase font-mono text-[10px] border-b border-white/[0.06]">
                  <tr>
                    <th className="py-3 px-6">Student Name</th>
                    <th className="py-3 px-6">Topic Mastery</th>
                    <th className="py-3 px-6">Streak</th>
                    <th className="py-3 px-6">Diagnosed Weak Concept</th>
                    <th className="py-3 px-6">Last Active</th>
                    <th className="py-3 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.04]">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5 px-6 font-semibold text-white flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 flex items-center justify-center text-[10px] font-mono">
                          {st.name[0]}
                        </span>
                        <span>{st.name}</span>
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-purple-500 to-cyan-400"
                              style={{ width: `${st.overallMastery}%` }}
                            />
                          </div>
                          <span className="font-mono text-slate-300 font-bold">{st.overallMastery}%</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-6 font-mono text-amber-400">🔥 {st.streakDays}d</td>
                      <td className="py-3.5 px-6">
                        <span className="text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded text-[11px]">
                          ⚠ {st.weakConcept}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 text-slate-400 font-mono">{st.lastActive}</td>
                      <td className="py-3.5 px-6 text-right">
                        <Link
                          href={`/chat?mode=socratic&class=${st.class}&topic=${encodeURIComponent(st.weakConcept)}`}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 transition"
                        >
                          Assign Remedial AI
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Homework & Assignments */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Assignment Creation Form */}
          <div className="astra-card rounded-xl p-6 border border-white/[0.06] space-y-4">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Create New Board Assignment
            </h3>
            <form onSubmit={handleCreateAssignment} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Assignment Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Unit 3 Heat Capacity Numericals"
                  className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-400">Due Date</label>
                <input
                  type="text"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  placeholder="e.g. Next Monday, 6:00 PM"
                  className="w-full bg-white/[0.04] border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-purple-400"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs transition shadow-md shadow-purple-900/30"
              >
                Publish to Class {selectedClass}
              </button>
            </form>
          </div>

          {/* Active Assignments List */}
          <div className="lg:col-span-2 space-y-3">
            {assignments.map((as) => (
              <div key={as.id} className="astra-card rounded-xl p-5 border border-white/[0.06] flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-bold border border-purple-500/30">
                      Class {as.targetClass}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">📅 {as.dueDate}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white">{as.title}</h4>
                  <p className="text-xs text-slate-400">
                    Submissions: <span className="font-bold text-white">{as.submittedCount}</span> / {as.totalStudents} completed
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] text-xs font-semibold text-slate-300 border border-white/[0.06] transition">
                    Review Submissions
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: Misconception Heatmap */}
      {activeTab === 'misconceptions' && (
        <div className="space-y-6">
          <div className="astra-card rounded-xl p-6 border border-white/[0.06] space-y-2">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              Diagnostic Misconception Radar (Class {selectedClass})
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              SOLVEX AI monitors real-time assessment responses and chat sessions to detect recurring conceptual misunderstandings before board exams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-300">Optics: Sign Convention in Mirror Formula</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-200">68% Error Rate</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Students consistently forget that focal length for a concave mirror is negative (f = -15 cm), resulting in inverted distance solutions.
              </p>
              <div className="pt-2 border-t border-rose-500/20">
                <span className="text-[11px] font-semibold text-rose-300">💡 Suggested Action:</span>
                <p className="text-xs text-slate-400 mt-0.5">Assign Remedial Socratic Session on Cartesian sign convention.</p>
              </div>
            </div>

            <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300">Electricity: EMF vs Terminal Voltage</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-200">54% Error Rate</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Confusion between open-circuit electromotive force (E) and closed-circuit terminal voltage (V = E - Ir) due to internal cell resistance.
              </p>
              <div className="pt-2 border-t border-amber-500/20">
                <span className="text-[11px] font-semibold text-amber-300">💡 Suggested Action:</span>
                <p className="text-xs text-slate-400 mt-0.5">Launch Virtual Battery Lab simulation for hands-on verification.</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
