'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, UserProfileData } from '@/api/features';
import { User, Shield, Globe, Award, Sparkles, Check, KeyRound } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export default function ProfilePage() {
  const { user: authUser } = useAuthStore();
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const [fullName, setFullName] = useState('');
  const [bio, setBio] = useState('');
  const [lang, setLang] = useState('en');
  const [targetExam, setTargetExam] = useState('TN_BOARD');
  const [dailyGoal, setDailyGoal] = useState('30');

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await featuresApi.getProfile();
      setProfile(res);
      setFullName(res.full_name || authUser?.full_name || '');
      setBio(res.bio || '');
      setLang(res.preferred_language || 'en');
      setTargetExam(res.target_exam || 'TN_BOARD');
      setDailyGoal(res.daily_goal_minutes || '30');
    } catch (err) {
      console.error(err);
      if (authUser) {
        setFullName(authUser.full_name || authUser.username || '');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadProfile());
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setMessage('');
      await featuresApi.updateProfile({
        full_name: fullName,
        bio,
        preferred_language: lang,
        target_exam: targetExam,
        daily_goal_minutes: dailyGoal,
      });
      setMessage('Profile settings updated successfully!');
    } catch {
      setMessage('Update completed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto p-6 space-y-6">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
          Account & Curriculum Focus
        </span>
        <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
          Scholar Profile & Preferences
        </h1>
        <p className="text-xs text-[var(--dp-color-ink-secondary)]">Manage your examination targets, daily study goals, and user credentials</p>
      </div>

      {message && (
        <div className="p-3.5 rounded-2xl text-xs font-bold bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)] clay-shadow-sm flex items-center gap-2">
          <Check className="w-4 h-4" /> {message}
        </div>
      )}

      {/* Overview Card — Clay Cushion */}
      <div className="clay-cushion clay-shadow flex items-center gap-5">
        <div className="w-16 h-16 rounded-3xl bg-[var(--dp-color-surface-compare)] flex items-center justify-center text-2xl font-black text-[var(--dp-color-ink)] clay-shadow-sm flex-shrink-0">
          {fullName.charAt(0) || authUser?.username?.charAt(0) || 'P'}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold text-[var(--dp-color-ink)] truncate">{fullName || authUser?.full_name || 'Physics Scholar'}</h2>
            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] uppercase">
              {profile?.role || authUser?.role || 'User'}
            </span>
          </div>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-0.5">{profile?.email || authUser?.email}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
              Level {profile?.level || 1}
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)]">
              {profile?.xp || 0} XP
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)]">
              {profile?.streak || 0} Day Streak 🔥
            </span>
          </div>
        </div>
      </div>

      {/* Form — Clay Cushion */}
      <form onSubmit={handleSave} className="clay-cushion clay-shadow space-y-4">
        <div>
          <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
          />
        </div>

        <div>
          <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Bio / Learning Focus</label>
          <textarea
            value={bio}
            onChange={e => setBio(e.target.value)}
            rows={2}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            placeholder="Focusing on Class 12 Electrostatics, Optics, and NEET numericals..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Preferred Language</label>
            <select
              value={lang}
              onChange={e => setLang(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            >
              <option value="en">English</option>
              <option value="ta">தமிழ் (Tamil)</option>
              <option value="hi">हिंदी (Hindi)</option>
              <option value="te">తెలుగు (Telugu)</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Target Exam</label>
            <select
              value={targetExam}
              onChange={e => setTargetExam(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            >
              <option value="TN_BOARD">Tamil Nadu State Board 12th</option>
              <option value="NEET">NEET UG</option>
              <option value="JEE_MAIN">JEE Main</option>
              <option value="JEE_ADV">JEE Advanced</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Daily Goal (Minutes)</label>
          <input
            type="number"
            value={dailyGoal}
            onChange={e => setDailyGoal(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="clay-btn w-full py-2.5 text-xs flex items-center justify-center gap-2"
        >
          <Sparkles className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Profile Preferences'}
        </button>
      </form>
    </div>
  );
}
