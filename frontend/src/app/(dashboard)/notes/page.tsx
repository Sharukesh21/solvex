'use client';

import React, { useEffect, useState } from 'react';
import { featuresApi, NoteItem, BookmarkItem } from '@/api/features';
import { BookMarked, Plus, Trash2, Tag, BookOpen, Download, Eye, Edit3 } from 'lucide-react';
import 'katex/dist/katex.min.css';
import renderMathInElement from 'katex/contrib/auto-render';

export default function NotesPage() {
  const [tab, setTab] = useState<'notes' | 'bookmarks'>('notes');
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);

  // New Note Modal / Input with Split Preview
  const [showAdd, setShowAdd] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newChapter, setNewChapter] = useState('');

  // Add MCQ Bookmark Modal
  const [showAddMcq, setShowAddMcq] = useState(false);
  const [mcqQuestion, setMcqQuestion] = useState('');
  const [mcqOptions, setMcqOptions] = useState({ A: '', B: '', C: '', D: '' });
  const [mcqCorrect, setMcqCorrect] = useState('');
  const [mcqExplanation, setMcqExplanation] = useState('');
  const [mcqChapter, setMcqChapter] = useState('');
  const [mcqSaving, setMcqSaving] = useState(false);

  const previewRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (previewRef.current && (showAdd || notes.length > 0)) {
      try {
        renderMathInElement(previewRef.current, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true },
          ],
          throwOnError: false,
        });
      } catch (err) {
        console.error('KaTeX rendering error:', err);
      }
    }
  }, [newContent, previewMode, notes]);

  const loadData = async () => {
    try {
      setLoading(true);
      if (tab === 'notes') {
        const res = await featuresApi.getNotes();
        setNotes(res);
      } else {
        const res = await featuresApi.getBookmarks();
        setBookmarks(res);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = requestAnimationFrame(() => loadData());
    return () => cancelAnimationFrame(id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const res = await featuresApi.createNote({
        title: newTitle,
        content: newContent,
        chapter_id: newChapter,
      });
      setNotes(prev => [res, ...prev]);
      setShowAdd(false);
      setNewTitle('');
      setNewContent('');
      setNewChapter('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await featuresApi.deleteNote(id);
      setNotes(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    try {
      await featuresApi.deleteBookmark(id);
      setBookmarks(prev => prev.filter(b => b.id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcqQuestion.trim() || !mcqCorrect.trim()) return;
    setMcqSaving(true);
    try {
      const payload = {
        question_text: mcqQuestion,
        options: mcqOptions,
        correct_answer: mcqCorrect,
        explanation: mcqExplanation,
        chapter: mcqChapter,
        difficulty: 'Medium',
        source: 'manual',
      };
      const res = await featuresApi.createBookmark(payload);
      setBookmarks(prev => [res, ...prev]);
      setShowAddMcq(false);
      setMcqQuestion(''); setMcqOptions({ A: '', B: '', C: '', D: '' });
      setMcqCorrect(''); setMcqExplanation(''); setMcqChapter('');
    } catch (err) {
      console.error(err);
    } finally {
      setMcqSaving(false);
    }
  };

  // Export notes collection as a downloadable Markdown / LaTeX booklet
  const handleExportBooklet = () => {
    let content = `# 📓 EV AI Physics — Personal Revision Booklet\n\n`;
    content += `Generated on: ${new Date().toLocaleDateString()}\n\n---\n\n`;
    notes.forEach((n, idx) => {
      content += `## ${idx + 1}. ${n.title}\n`;
      if (n.chapter_id) content += `**Chapter:** ${n.chapter_id}\n\n`;
      content += `${n.content}\n\n---\n\n`;
    });

    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `physics_revision_booklet_${Date.now()}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
            Personal Physics Notebook
          </span>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
            Notes & Question Bookmarks
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)]">Your saved derivations, mnemonic formulas, and bookmarked board MCQs</p>
        </div>

        <div className="flex items-center gap-3">
          {notes.length > 0 && tab === 'notes' && (
            <button
              onClick={handleExportBooklet}
              className="clay-btn text-xs px-3.5 py-1.5 flex items-center gap-1.5"
              title="Download Notes as Markdown / LaTeX Booklet"
            >
              <Download className="w-3.5 h-3.5" /> Export Booklet
            </button>
          )}

          <div className="flex p-1 rounded-full bg-[var(--dp-color-surface)] clay-shadow-sm">
            <button
              onClick={() => setTab('notes')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                tab === 'notes' ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]' : 'text-[var(--dp-color-ink-secondary)]'
              }`}
            >
              Notes ({notes.length})
            </button>
            <button
              onClick={() => setTab('bookmarks')}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${
                tab === 'bookmarks' ? 'bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]' : 'text-[var(--dp-color-ink-secondary)]'
              }`}
            >
              Saved MCQs ({bookmarks.length})
            </button>
          </div>

          {tab === 'notes' && (
            <button
              onClick={() => setShowAdd(!showAdd)}
              className="clay-btn text-xs px-3.5 py-1.5 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add Note
            </button>
          )}
          {tab === 'bookmarks' && (
            <button
              onClick={() => setShowAddMcq(!showAddMcq)}
              className="clay-btn text-xs px-3.5 py-1.5 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> Add MCQ
            </button>
          )}
        </div>
      </div>

      {/* Add Note Form with Real-Time KaTeX Split Preview */}
      {showAdd && (
        <form onSubmit={handleCreateNote} className="clay-cushion clay-shadow space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h3 className="text-xs font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">Create Physics Note</h3>
            <button
              type="button"
              onClick={() => setPreviewMode(!previewMode)}
              className="text-[11px] font-bold text-[var(--dp-color-ink)] flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--dp-color-ground)] hover:bg-black/5"
            >
              {previewMode ? <Edit3 className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              {previewMode ? 'Edit Mode' : 'Live KaTeX Preview'}
            </button>
          </div>

          <input
            type="text"
            placeholder="Title (e.g. Total Internal Reflection Boundary Conditions)"
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
            required
          />
          <input
            type="text"
            placeholder="Chapter (e.g. Ray Optics)"
            value={newChapter}
            onChange={e => setNewChapter(e.target.value)}
            className="w-full px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
          />

          {!previewMode ? (
            <textarea
              placeholder="Write concepts, derivations, formulas in LaTeX (e.g. $F = \frac{1}{4\pi\varepsilon_0}\frac{q_1 q_2}{r^2}$)..."
              rows={4}
              value={newContent}
              onChange={e => setNewContent(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none font-mono"
              required
            />
          ) : (
            <div
              ref={previewRef}
              className="w-full min-h-[100px] p-4 rounded-2xl bg-[var(--dp-color-ground)] text-xs text-[var(--dp-color-ink)] leading-relaxed overflow-x-auto border border-[var(--dp-color-ink)]/10"
            >
              {newContent ? (
                <div className="whitespace-pre-wrap">{newContent}</div>
              ) : (
                <span className="text-[var(--dp-color-ink-secondary)] italic">Type LaTeX or text above to preview math equations.</span>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-1.5 text-xs font-bold text-[var(--dp-color-ink-secondary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="clay-btn text-xs px-4 py-1.5"
            >
              Save Note
            </button>
          </div>
        </form>
      )}

      {/* Add MCQ Bookmark Form */}
      {showAddMcq && (
        <form onSubmit={handleSaveMcq} className="clay-cushion clay-shadow space-y-3">
          <h3 className="text-xs font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">Bookmark an MCQ Question</h3>
          <input
            type="text"
            placeholder="Question (e.g. The SI unit of electric flux is...)"
            value={mcqQuestion}
            onChange={e => setMcqQuestion(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
            required
          />
          <div className="grid grid-cols-2 gap-2">
            {(['A', 'B', 'C', 'D'] as const).map(opt => (
              <input
                key={opt}
                type="text"
                placeholder={`Option ${opt}`}
                value={mcqOptions[opt]}
                onChange={e => setMcqOptions(prev => ({ ...prev, [opt]: e.target.value }))}
                className="px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Correct Answer (A / B / C / D or full text)"
              value={mcqCorrect}
              onChange={e => setMcqCorrect(e.target.value)}
              className="px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
              required
            />
            <input
              type="text"
              placeholder="Chapter (e.g. Ray Optics)"
              value={mcqChapter}
              onChange={e => setMcqChapter(e.target.value)}
              className="px-4 py-2 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
            />
          </div>
          <textarea
            placeholder="Explanation / Why this is correct (optional)"
            rows={2}
            value={mcqExplanation}
            onChange={e => setMcqExplanation(e.target.value)}
            className="w-full px-4 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-medium text-[var(--dp-color-ink)] focus:outline-none"
          />
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setShowAddMcq(false)} className="px-4 py-1.5 text-xs font-bold text-[var(--dp-color-ink-secondary)]">Cancel</button>
            <button type="submit" disabled={mcqSaving} className="clay-btn text-xs px-4 py-1.5">
              {mcqSaving ? 'Saving...' : 'Save MCQ'}
            </button>
          </div>
        </form>
      )}

      {/* Content Grid */}
      {tab === 'notes' ? (
        <div className="grid grid-cols-2 gap-4">
          {notes.map(n => (
            <div key={n.id} className="clay-cushion clay-shadow space-y-2 relative group hover:scale-[1.01] transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-extrabold text-[var(--dp-color-ink)]">{n.title}</h4>
                  {n.chapter_id && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-compare)] text-[var(--dp-color-ink)] inline-block mt-1">
                      {n.chapter_id}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleDeleteNote(n.id)}
                  className="opacity-0 group-hover:opacity-100 p-1.5 text-[var(--dp-color-ink)] hover:bg-black/10 rounded-xl transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-[var(--dp-color-ink-secondary)] whitespace-pre-wrap leading-relaxed pt-1">{n.content}</p>
              <span className="text-[10px] text-[var(--dp-color-ink-secondary)] block pt-2 border-t border-[var(--dp-color-ink)]/10">
                {new Date(n.updated_at).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {bookmarks.map(b => (
            <div key={b.id} className="clay-cushion clay-shadow flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
                    {b.chapter || 'Physics'}
                  </span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)] uppercase">
                    {b.difficulty}
                  </span>
                </div>
                <p className="text-xs font-bold text-[var(--dp-color-ink)] pt-1">{b.question_text}</p>
                {b.explanation && <p className="text-[11px] text-[var(--dp-color-ink-secondary)] mt-1.5 bg-[var(--dp-color-ground)] p-2.5 rounded-2xl">{b.explanation}</p>}
              </div>
              <button
                onClick={() => handleDeleteBookmark(b.id)}
                className="p-1.5 text-[var(--dp-color-ink)] hover:bg-black/10 rounded-xl transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
