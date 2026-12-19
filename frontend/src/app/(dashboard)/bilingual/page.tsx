'use client';

import React, { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/authStore';

interface GlossaryItem {
  class_grade?: number;
  english: string;
  tamil: string;
  phonetic: string;
  symbol: string;
  definition_en: string;
  definition_ta: string;
  unit: string;
  chapter: string;
}

export default function BilingualGlossaryPage() {
  const { user } = useAuthStore();
  const isTeacherOrAdmin = user?.role === 'teacher' || user?.role === 'admin';

  const [selectedClass, setSelectedClass] = useState<number | 'all'>('all');
  const [activeTab, setActiveTab] = useState<'bilingual' | 'english' | 'tamil'>('bilingual');
  const [searchTerm, setSearchTerm] = useState('');
  const [terms, setTerms] = useState<GlossaryItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Teacher term creation modal state
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTerm, setNewTerm] = useState({
    class_grade: 10,
    english: '',
    tamil: '',
    phonetic: '',
    symbol: '',
    definition_en: '',
    definition_ta: '',
    unit: '',
    chapter: '',
  });
  const [submittingTerm, setSubmittingTerm] = useState(false);
  const [addMessage, setAddMessage] = useState('');

  const fetchGlossary = async (clsGrade: number | 'all', search: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (clsGrade !== 'all') params.append('class_grade', clsGrade.toString());
      if (search) params.append('query', search);

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/bilingual/glossary?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setTerms(data);
      }
    } catch (e) {
      console.warn('Error fetching glossary:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      fetchGlossary(selectedClass, searchTerm);
    });
    return () => cancelAnimationFrame(id);
  }, [selectedClass, searchTerm]);

  const speak = (text: string, lang: 'ta-IN' | 'en-IN') => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  const handleAddTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTerm.english.trim() || !newTerm.tamil.trim()) return;

    setSubmittingTerm(true);
    setAddMessage('');
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/bilingual/glossary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTerm),
      });
      if (res.ok) {
        setAddMessage('✓ Term successfully contributed to curriculum glossary!');
        setTimeout(() => {
          setShowAddModal(false);
          setAddMessage('');
          setNewTerm({
            class_grade: 10,
            english: '',
            tamil: '',
            phonetic: '',
            symbol: '',
            definition_en: '',
            definition_ta: '',
            unit: '',
            chapter: '',
          });
          fetchGlossary(selectedClass, searchTerm);
        }, 1500);
      }
    } catch {
      setAddMessage('Failed to save term. Please try again.');
    } finally {
      setSubmittingTerm(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Header */}
      <div
        className="p-6 flex flex-col md:flex-row justify-between items-center gap-4"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <div>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center gap-2">
            🌐 Tamil + English Synchronized Physics Glossary
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">
            Curriculum Aligned Terminology for Classes 6 through 12 · Dual-Language Audio Pronunciation
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Mode Tabs */}
          <div className="flex bg-white/40 p-1.5 rounded-2xl gap-1">
            <button
              onClick={() => setActiveTab('bilingual')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition ${activeTab === 'bilingual' ? 'bg-white shadow text-black' : 'text-stone-700'}`}
            >
              Bilingual View
            </button>
            <button
              onClick={() => setActiveTab('tamil')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition ${activeTab === 'tamil' ? 'bg-white shadow text-black' : 'text-stone-700'}`}
            >
              தமிழ் மட்டும்
            </button>
            <button
              onClick={() => setActiveTab('english')}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl transition ${activeTab === 'english' ? 'bg-white shadow text-black' : 'text-stone-700'}`}
            >
              English Only
            </button>
          </div>

          {/* Teacher/Admin Add Term Button */}
          {isTeacherOrAdmin && (
            <button
              onClick={() => setShowAddModal(true)}
              className="px-3.5 py-2 text-xs font-black bg-stone-900 text-white rounded-xl shadow hover:bg-black transition"
            >
              + Add Term (Faculty)
            </button>
          )}
        </div>
      </div>

      {/* Class Selector Bar */}
      <div className="p-4 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="text-xs font-bold text-stone-500 whitespace-nowrap mr-2">Filter by Class:</span>
          <button
            onClick={() => setSelectedClass('all')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition ${
              selectedClass === 'all' ? 'bg-stone-900 text-white shadow' : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
            }`}
          >
            All Classes (6–12)
          </button>
          {[6, 7, 8, 9, 10, 11, 12].map((cls) => (
            <button
              key={cls}
              onClick={() => setSelectedClass(cls)}
              className={`px-3 py-1.5 text-xs font-bold rounded-xl whitespace-nowrap transition ${
                selectedClass === cls ? 'bg-pink-600 text-white shadow' : 'bg-stone-100 hover:bg-stone-200 text-stone-700'
              }`}
            >
              Class {cls}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="pt-2 flex gap-2">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search physics terms in Tamil or English (e.g. Electric Flux, விசை, அழுத்தம், Capacitance)..."
            className="clay-input flex-1 text-xs px-3 py-2.5 rounded-xl border border-stone-300"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="text-xs px-3 py-2 bg-stone-200 text-stone-700 rounded-xl font-bold"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Terms Grid */}
      {loading ? (
        <div className="text-center py-12 text-xs font-bold text-stone-500">Loading curriculum terms...</div>
      ) : terms.length === 0 ? (
        <div className="text-center py-12 text-xs font-bold text-stone-500">No glossary terms found matching your query.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {terms.map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm space-y-3 hover:shadow-md transition"
            >
              {/* Card Header */}
              <div className="flex justify-between items-start">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded-md bg-stone-100 font-bold text-stone-600">
                      Class {item.class_grade || 12}
                    </span>
                    <span className="text-xs text-stone-500 font-medium">{item.chapter}</span>
                  </div>

                  {activeTab !== 'tamil' && (
                    <h3 className="text-base font-black text-stone-900 mt-1 flex items-center gap-2">
                      {item.english}
                      <button
                        onClick={() => speak(item.english, 'en-IN')}
                        title="Pronounce in English"
                        className="text-xs p-1 rounded-lg hover:bg-stone-200 transition"
                      >
                        🔊
                      </button>
                    </h3>
                  )}

                  {activeTab !== 'english' && (
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-base font-black text-pink-700">{item.tamil}</span>
                      <span className="text-xs text-stone-500 font-mono">({item.phonetic})</span>
                      <button
                        onClick={() => speak(item.tamil, 'ta-IN')}
                        title="Pronounce in Tamil"
                        className="text-xs p-1 rounded-lg bg-pink-100 hover:bg-pink-200 transition"
                      >
                        🗣️ தமிழ்
                      </button>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-bold px-2 py-1 bg-stone-100 rounded-lg text-stone-800">
                    {item.symbol || '—'}
                  </span>
                </div>
              </div>

              {/* Definitions */}
              <div className="space-y-2 pt-1 border-t border-stone-100 text-xs text-stone-700 leading-relaxed">
                {activeTab !== 'tamil' && (
                  <div>
                    <strong className="text-[10px] uppercase text-stone-400 block">English Definition:</strong>
                    <p>{item.definition_en}</p>
                  </div>
                )}
                {activeTab !== 'english' && (
                  <div className="text-pink-950">
                    <strong className="text-[10px] uppercase text-pink-700 block">தமிழ் விளக்கம்:</strong>
                    <p>{item.definition_ta}</p>
                  </div>
                )}
              </div>

              {/* Unit Footer */}
              <div className="pt-2 border-t border-stone-100 flex justify-between items-center text-[11px] text-stone-500">
                <span>SI Unit: <strong className="text-stone-800 font-mono">{item.unit || 'Standard'}</strong></span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TEACHER ADD TERM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b">
              <h3 className="font-black text-base text-stone-900">
                ➕ Add Technical Term (Tamil + English)
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-stone-400 hover:text-black">
                ✕
              </button>
            </div>

            <form onSubmit={handleAddTerm} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-600 block mb-1">Class Grade:</label>
                  <select
                    value={newTerm.class_grade}
                    onChange={(e) => setNewTerm({ ...newTerm, class_grade: Number(e.target.value) })}
                    className="w-full clay-input p-2"
                  >
                    {[6, 7, 8, 9, 10, 11, 12].map((g) => (
                      <option key={g} value={g}>Class {g}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-stone-600 block mb-1">Chapter / Unit:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Optics / விசை"
                    value={newTerm.chapter}
                    onChange={(e) => setNewTerm({ ...newTerm, chapter: e.target.value })}
                    className="w-full clay-input p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-600 block mb-1">English Word:</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Electric Flux"
                    value={newTerm.english}
                    onChange={(e) => setNewTerm({ ...newTerm, english: e.target.value })}
                    className="w-full clay-input p-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-pink-700 block mb-1">தமிழ் சொல் (Tamil):</label>
                  <input
                    type="text"
                    required
                    placeholder="எ.கா. மின்பாயம்"
                    value={newTerm.tamil}
                    onChange={(e) => setNewTerm({ ...newTerm, tamil: e.target.value })}
                    className="w-full clay-input p-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-stone-600 block mb-1">Phonetic Spelling:</label>
                  <input
                    type="text"
                    placeholder="e.g. Minpaayam"
                    value={newTerm.phonetic}
                    onChange={(e) => setNewTerm({ ...newTerm, phonetic: e.target.value })}
                    className="w-full clay-input p-2"
                  />
                </div>
                <div>
                  <label className="font-bold text-stone-600 block mb-1">Symbol &amp; SI Unit:</label>
                  <input
                    type="text"
                    placeholder="Φ_E · N m² C⁻¹"
                    value={newTerm.unit}
                    onChange={(e) => setNewTerm({ ...newTerm, unit: e.target.value })}
                    className="w-full clay-input p-2"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-stone-600 block mb-1">English Definition:</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Explain the technical meaning..."
                  value={newTerm.definition_en}
                  onChange={(e) => setNewTerm({ ...newTerm, definition_en: e.target.value })}
                  className="w-full clay-input p-2"
                />
              </div>

              <div>
                <label className="font-bold text-pink-700 block mb-1">தமிழ் விளக்கம் (Tamil Definition):</label>
                <textarea
                  rows={2}
                  required
                  placeholder="விளக்கம் தமிழில்..."
                  value={newTerm.definition_ta}
                  onChange={(e) => setNewTerm({ ...newTerm, definition_ta: e.target.value })}
                  className="w-full clay-input p-2"
                />
              </div>

              {addMessage && (
                <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-800 font-bold text-center">
                  {addMessage}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl bg-stone-100 text-stone-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingTerm}
                  className="px-5 py-2 rounded-xl bg-pink-600 hover:bg-pink-700 text-white font-black shadow"
                >
                  {submittingTerm ? 'Publishing...' : 'Save to Curriculum Glossary'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
