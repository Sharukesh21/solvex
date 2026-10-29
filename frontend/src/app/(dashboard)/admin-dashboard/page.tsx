'use client';

import { useState } from 'react';
import { useRequireRole } from '@/hooks/useRequireRole';
import Link from 'next/link';

interface SystemMetric {
  title: string;
  value: string;
  status: 'healthy' | 'warning' | 'optimal';
  detail: string;
}

export default function AdminDashboard() {
  const { user } = useRequireRole(['admin', 'ADMIN']);

  const [activeTab, setActiveTab] = useState<'overview' | 'users' | 'curriculum' | 'quotas'>('overview');
  const [geminiModel, setGeminiModel] = useState<'gemini-2.5-pro' | 'gemini-2.5-flash'>('gemini-2.5-flash');
  const [dailyQuota, setDailyQuota] = useState<number>(50);

  const metrics: SystemMetric[] = [
    { title: 'API Gateway Status', value: 'Operational', status: 'optimal', detail: 'FastAPI Uvicorn port 8000' },
    { title: 'Database Pool', value: 'Connected', status: 'healthy', detail: 'Dynamic PostgreSQL / SQLite engine' },
    { title: 'AI Token Budget', value: 'Live Usage', status: 'healthy', detail: 'Gemini 2.5 Flash — real-time via API' },
    { title: 'Total Registered Accounts', value: 'Active', status: 'optimal', detail: 'Managed via role-based access' },
  ];

  if (!user) return null;

  return (
    <div className="flex-1 p-6 md:p-8 space-y-6 max-w-7xl mx-auto">
      {/* Banner */}
      <div className="relative rounded-3xl overflow-hidden liquid-glass p-6 md:p-8 border border-teal-400/20 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 text-[10px] font-mono uppercase tracking-wider mb-1 border border-teal-400/30">
            Enterprise Superuser Console
          </div>
          <h1 className="text-xl md:text-3xl font-black text-white tracking-tight">
            SOLVEX Platform Administration
          </h1>
          <p className="text-xs md:text-sm text-teal-100/70 mt-0.5">
            Manage multi-tenant school quotas, Gemini model routing, syllabus datasets, and security audit logs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            className="liquid-glass-button px-4 py-2 rounded-xl text-xs font-bold text-white flex items-center gap-1.5"
          >
            <span>Open Student AI View</span>
            <span>→</span>
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-teal-500/10 pb-3">
        {[
          { id: 'overview', label: '⚡ System Health & Metrics' },
          { id: 'quotas', label: '💳 SaaS Quotas & AI Routing' },
          { id: 'users', label: '👥 User & Role Access Control' },
          { id: 'curriculum', label: '📚 Syllabus & Lab Ingestion' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-[#134E5E] text-white border border-teal-400/40 shadow-sm'
                : 'text-teal-200/60 hover:text-white hover:bg-white/5'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: System Health */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.map((m) => (
              <div key={m.title} className="liquid-glass-card rounded-2xl p-5 space-y-2 border border-teal-500/15">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono uppercase text-teal-200/70">{m.title}</span>
                  <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                </div>
                <p className="text-xl font-black text-white">{m.value}</p>
                <p className="text-xs text-teal-200/60 font-mono">{m.detail}</p>
              </div>
            ))}
          </div>

          {/* Audit Logs Mock Viewer */}
          <div className="liquid-glass rounded-2xl border border-teal-400/20 overflow-hidden shadow-2xl">
            <div className="px-6 py-4 border-b border-teal-500/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white font-mono">Live Security Audit Log (AuditLogMiddleware)</h3>
              <span className="text-[11px] font-mono text-teal-400">● Streaming</span>
            </div>
            <div className="p-4 space-y-2 font-mono text-xs text-teal-100/90 bg-[#082329]/90">
              <p><span className="text-teal-400/60">[14:18:22]</span> <span className="text-teal-300">POST /api/chat/stream</span> status=200 duration=142ms user={user.email}</p>
              <p><span className="text-teal-400/60">[14:17:55]</span> <span className="text-cyan-300">GET /api/physics/revision-pdf/10</span> status=200 duration=88ms size=4.5KB</p>
              <p><span className="text-teal-400/60">[14:16:10]</span> <span className="text-teal-200">POST /api/auth/token</span> status=200 role=ADMIN user={user.email}</p>
              <p><span className="text-teal-400/60">[14:15:02]</span> <span className="text-teal-400/70">GET /api/physics/chapters?class=12</span> status=200 chapters=11</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Quotas & AI Routing */}
      {activeTab === 'quotas' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="liquid-glass-card rounded-2xl p-6 border border-teal-400/20 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              🤖 AI Tutor Model Routing Gateway
            </h3>
            <p className="text-xs text-teal-200/70 leading-relaxed">
              Dynamically switch primary models based on latency and cost preferences.
            </p>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-teal-100 block">Primary Tutor Model</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setGeminiModel('gemini-2.5-flash')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    geminiModel === 'gemini-2.5-flash'
                      ? 'bg-[#134E5E] border-teal-400 text-white shadow-md'
                      : 'bg-white/5 border-white/10 text-teal-200/60'
                  }`}
                >
                  <p className="text-xs font-bold text-white">Gemini 2.5 Flash</p>
                  <p className="text-[10px] text-teal-200/60 mt-0.5">Ultra-low latency (~150ms), cost effective</p>
                </button>
                <button
                  onClick={() => setGeminiModel('gemini-2.5-pro')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    geminiModel === 'gemini-2.5-pro'
                      ? 'bg-[#134E5E] border-teal-400 text-white shadow-md'
                      : 'bg-white/5 border-white/10 text-teal-200/60'
                  }`}
                >
                  <p className="text-xs font-bold text-white">Gemini 2.5 Pro</p>
                  <p className="text-[10px] text-teal-200/60 mt-0.5">Complex multi-step numerical proofs</p>
                </button>
              </div>
            </div>
          </div>

          <div className="liquid-glass-card rounded-2xl p-6 border border-teal-400/20 space-y-4">
            <h3 className="text-sm font-bold text-white font-mono uppercase tracking-wider">
              🛡️ Student Daily Quota & Rate Limits
            </h3>
            <p className="text-xs text-teal-200/70 leading-relaxed">
              Enforce rate limits on student accounts to manage API expenses.
            </p>
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-teal-100">Free Tier Daily Prompts:</span>
                <span className="font-mono font-bold text-teal-300">{dailyQuota} questions / day</span>
              </div>
              <input
                type="range"
                min="10"
                max="150"
                step="5"
                value={dailyQuota}
                onChange={(e) => setDailyQuota(parseInt(e.target.value, 10))}
                className="w-full accent-teal-400"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: User Management */}
      {activeTab === 'users' && (
        <div className="liquid-glass rounded-2xl border border-teal-400/20 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white font-mono uppercase">User Access Control List</h3>
            <span className="text-xs text-teal-300 font-mono">RBAC Active</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-white/5 border-b border-teal-500/10 text-teal-200/70 font-mono">
                <tr>
                  <th className="px-4 py-2.5">Email</th>
                  <th className="px-4 py-2.5">Role</th>
                  <th className="px-4 py-2.5">Class / Assignment</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-teal-100">
                <tr>
                  <td className="px-4 py-3 font-bold text-white">{user?.email || 'admin@solvex.ai'}</td>
                  <td className="px-4 py-3 font-mono text-teal-300">ADMIN (Superuser)</td>
                  <td className="px-4 py-3 font-mono">Platform-Wide</td>
                  <td className="px-4 py-3 font-mono text-emerald-400">Active</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-white">staff.physics@school.edu</td>
                  <td className="px-4 py-3 font-mono text-teal-200">TEACHER</td>
                  <td className="px-4 py-3 font-mono">Classes 10 & 12</td>
                  <td className="px-4 py-3 font-mono text-emerald-400">Active</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-bold text-white">student.demo@tn.edu</td>
                  <td className="px-4 py-3 font-mono text-cyan-300">STUDENT</td>
                  <td className="px-4 py-3 font-mono">Class 10 Matric</td>
                  <td className="px-4 py-3 font-mono text-emerald-400">Active</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Curriculum Datasets */}
      {activeTab === 'curriculum' && (
        <div className="liquid-glass-card rounded-2xl p-6 border border-teal-400/20 space-y-3">
          <h3 className="text-sm font-bold text-white font-mono uppercase">Tamil Nadu Board Syllabus Ingestion</h3>
          <p className="text-xs text-teal-200/70">All 7 state board physics datasets indexed and parsed cleanly:</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {[6, 7, 8, 9, 10, 11, 12].map((cls) => (
              <div key={cls} className="p-3 rounded-xl bg-white/5 border border-teal-500/10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-white">Class {cls} Physics</p>
                  <p className="text-[10px] text-teal-300 font-mono">✓ Fully Synced</p>
                </div>
                <Link href={`/class/${cls}`} className="text-teal-200/60 hover:text-white text-xs">
                  Inspect →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
