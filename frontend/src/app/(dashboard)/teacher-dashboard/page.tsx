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

  // High-Yield Production Mock Data for Class 10 & 12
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
      <div className="relative rounded-3xl overflow-hidden liquid-glass p-6 md:p-8 border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-mono uppercase tracking-wider mb-1">
            Faculty Command Center
          </div>
          <h1 className="text-xl md:text-3xl font-black text-white tracking-tight">
            Professor {user.full_name || 'Instructor'} — Class Portal
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            Real-time student diagnostic metrics, misconception detection, and automated assignment grading.
          </p>
        </div>

        {/* Class Filter */}
        <div className="flex items-center gap-2">
          {[9, 10, 11, 12].map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                selectedClass === cls
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/50'
                  : 'liquid-glass text-slate-400 hover:text-white border border-white/5'
              }`}
            >
              Class {cls}
            </button>
          ))}
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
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
                ? 'bg-white/10 text-white border border-white/15 shadow-sm'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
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
            <div className="liquid-glass-card rounded-2xl p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-slate-400">Class Average Mastery</p>
              <p className="text-2xl font-black text-emerald-400">79.8%</p>
              <p className="text-xs text-slate-500">↑ 4.2% from last week</p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-slate-400">Active Daily Students</p>
              <p className="text-2xl font-black text-cyan-400">38 / 42</p>
              <p className="text-xs text-slate-500">90.4% participation rate</p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-slate-400">Top Weakness Detected</p>
              <p className="text-sm font-bold text-amber-300">Snell's Law Sin(i)/Sin(r)</p>
              <p className="text-xs text-slate-500">14 students struggled in quiz</p>
            </div>
            <div className="liquid-glass-card rounded-2xl p-4 space-y-1">
              <p className="text-[10px] font-mono uppercase text-slate-400">Lab Experiments Logged</p>
              <p className="text-2xl font-black text-indigo-400">128</p>
              <p className="text-xs text-slate-500">Ohm's Law & Pendulum Labs</p>
            </div>
          </div>

          {/* Student Table */}
          <div className="liquid-glass rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono">Enrolled Students — Class {selectedClass}</h3>
              <span className="text-xs text-slate-400 font-mono">Live Sync</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-mono">
                  <tr>
                    <th className="px-6 py-3">Student Name</th>
                    <th className="px-6 py-3">Topic Mastery</th>
                    <th className="px-6 py-3">Streak</th>
                    <th className="px-6 py-3">Diagnosed Weak Concept</th>
                    <th className="px-6 py-3">Last Active</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                  {students.map((st) => (
                    <tr key={st.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-6 py-3.5 font-bold text-white flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px] font-bold">
                          {st.name[0]}
                        </span>
                        <span>{st.name}</span>
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                            <div className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full" style={{ width: `${st.overallMastery}%` }} />
                          </div>
                          <span className="font-mono text-[11px] font-bold text-white">{st.overallMastery}%</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-amber-300">🔥 {st.streakDays}d</td>
                      <td className="px-6 py-3.5 text-rose-300 font-medium">⚠️ {st.weakConcept}</td>
                      <td className="px-6 py-3.5 font-mono text-slate-400">{st.lastActive}</td>
                      <td className="px-6 py-3.5 text-right">
                        <Link href="/dashboard" className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-cyan-300 border border-white/10 text-[10px]">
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

      {/* TAB 2: Assignments */}
      {activeTab === 'assignments' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Assignment Form */}
          <div className="liquid-glass-card rounded-2xl p-6 border border-white/10 space-y-4 h-fit">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              ➕ Assign Physics Task
            </h3>
            <form onSubmit={handleCreateAssignment} className="space-y-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Assignment Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Unit 3 Kinematics Trajectory Quiz"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Due Date</label>
                <input
                  type="text"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  placeholder="e.g. Next Monday, 6:00 PM"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors shadow-lg shadow-emerald-950/40"
              >
                Publish to Class {selectedClass}
              </button>
            </form>
          </div>

          {/* Active Assignments List */}
          <div className="lg:col-span-2 space-y-3">
            {assignments.map((as) => (
              <div key={as.id} className="liquid-glass rounded-2xl p-5 border border-white/10 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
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
                  <button className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 border border-white/10">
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
        <div className="liquid-glass-card rounded-2xl p-6 border border-white/10 space-y-4">
          <div>
            <h3 className="text-base font-bold text-white">AI-Detected Conceptual Friction Points</h3>
            <p className="text-xs text-slate-400 mt-1">
              Synthesized by the Socratic and Mistake Intelligence engines from recent quiz and chat attempts.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-rose-300">Optics: Sign Convention in Mirror Formula</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-200">68% Error Rate</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Students consistently forget that focal length for a concave mirror is negative (\(f = -15\text{ cm}\)), resulting in inverted distance solutions.
              </p>
              <div className="pt-2 border-t border-rose-500/20">
                <span className="text-[11px] font-semibold text-amber-300">💡 Suggested Action:</span>
                <span className="text-[11px] text-slate-300 ml-1">Run Ray Optics simulation in tomorrow's lecture.</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300">Current: Terminal Potential vs EMF</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-200">54% Error Rate</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                Confusion between open-circuit electromotive force (\(\mathcal{E}\)) and closed-circuit terminal voltage (\(V = \mathcal{E} - Ir\)).
              </p>
              <div className="pt-2 border-t border-amber-500/20">
                <span className="text-[11px] font-semibold text-amber-300">💡 Suggested Action:</span>
                <span className="text-[11px] text-slate-300 ml-1">Launch Metre Bridge Virtual Lab for internal resistance demonstration.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
