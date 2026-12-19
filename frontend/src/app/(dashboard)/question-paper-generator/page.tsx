'use client';

import React, { useState } from 'react';
import { FileDown, Printer, Sparkles, CheckCircle2, BookOpen, AlertCircle, Download } from 'lucide-react';
import { api } from '@/api/client';
import { SERVER_ORIGIN } from '@/api/client';

interface MCQ {
  q_no: number;
  question: string;
  options: string[];
  answer: string;
  explanation?: string;
}

interface ShortQ {
  q_no: number;
  question: string;
  marks: number;
  key_points?: string[];
}

interface LongQ {
  q_no: number;
  option_a: string;
  option_b: string;
  marks: number;
  breakdown?: string;
}

interface ExamPaper {
  title: string;
  student_class: number;
  total_marks: number;
  duration_minutes: number;
  general_instructions?: string[];
  part_1_mcqs: MCQ[];
  part_2_short: ShortQ[];
  part_3_brief: ShortQ[];
  part_4_long: LongQ[];
}

interface GenerateResponse {
  exam_id: string;
  paper: ExamPaper;
}

export default function QuestionPaperGeneratorPage() {
  const [standard, setStandard] = useState('12');
  const [duration, setDuration] = useState('180');
  const [pattern, setPattern] = useState('TN_BOARD_FULL');
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<GenerateResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showAnswers, setShowAnswers] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    try {
      setGenerating(true);
      const res = await api.post<GenerateResponse>('/exams/generate', {
        student_class: parseInt(standard, 10),
        duration_minutes: parseInt(duration, 10),
        pattern,
      });
      setResult(res);
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to generate exam paper. Please try again.');
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => window.print();

  const handleDownloadPDF = () => {
    if (!result) return;
    window.open(`${SERVER_ORIGIN}/api/exams/download-pdf/${result.exam_id}`, '_blank');
  };

  const paper = result?.paper;

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
            Tamil Nadu State Board Physics
          </span>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
            <BookOpen className="w-6 h-6" /> AI Question Paper &amp; Blueprint Generator
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)]">Official Higher Secondary exam blueprints with answer schemes and marking rubrics</p>
        </div>

        {paper && (
          <div className="flex gap-2">
            <button
              onClick={() => setShowAnswers(v => !v)}
              className="clay-btn text-xs px-4 py-2 flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {showAnswers ? 'Hide Answers' : 'Show Answers'}
            </button>
            <button
              onClick={handleDownloadPDF}
              className="clay-btn text-xs px-4 py-2 flex items-center gap-2"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button
              onClick={handlePrint}
              className="clay-btn text-xs px-4 py-2 flex items-center gap-2"
            >
              <Printer className="w-4 h-4" /> Print
            </button>
          </div>
        )}
      </div>

      {/* Config Form */}
      <form onSubmit={handleGenerate} className="clay-cushion clay-shadow space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Class Level</label>
            <select
              value={standard}
              onChange={e => setStandard(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            >
              <option value="12">Class 12 (Higher Secondary)</option>
              <option value="11">Class 11</option>
              <option value="10">Class 10 (SSLC)</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Pattern</label>
            <select
              value={pattern}
              onChange={e => setPattern(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            >
              <option value="TN_BOARD_FULL">TN Board Full (70 Marks)</option>
              <option value="NEET_MOCK">NEET Mock</option>
              <option value="JEE_MOCK">JEE Mock</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-bold text-[var(--dp-color-ink-secondary)] uppercase tracking-wider block mb-1.5">Duration</label>
            <select
              value={duration}
              onChange={e => setDuration(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[var(--dp-color-ground)] text-xs font-bold text-[var(--dp-color-ink)] focus:outline-none clay-shadow-sm"
            >
              <option value="90">90 mins (Unit Test)</option>
              <option value="180">180 mins (Full Board)</option>
              <option value="120">120 mins (Mock)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={generating}
          className="clay-btn w-full py-3 flex items-center justify-center gap-2 text-xs"
        >
          <Sparkles className="w-4 h-4" />
          {generating ? 'Assembling Exam Paper & Marking Key…' : 'Generate Official Exam Paper'}
        </button>
      </form>

      {/* Error */}
      {error && (
        <div className="clay-cushion clay-shadow flex items-center gap-3 border border-red-300/30">
          <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
          <p className="text-xs text-[var(--dp-color-ink)]">{error}</p>
        </div>
      )}

      {/* Generated Paper */}
      {paper && (
        <div className="space-y-5 print:space-y-4">
          {/* Paper Header */}
          <div className="clay-cushion clay-shadow text-center space-y-1">
            <span className="text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[var(--dp-color-surface-support)] text-[var(--dp-color-ink)]">
              Government of Tamil Nadu · Directorate of School Education
            </span>
            <h2 className="text-base font-extrabold text-[var(--dp-color-ink)] mt-2 uppercase tracking-wide">{paper.title}</h2>
            <p className="text-xs text-[var(--dp-color-ink-secondary)]">
              Maximum Marks: {paper.total_marks} &nbsp;|&nbsp; Time Allowed: {paper.duration_minutes} minutes
            </p>
            {paper.general_instructions && paper.general_instructions.length > 0 && (
              <ul className="text-[10px] text-[var(--dp-color-ink-secondary)] mt-2 space-y-0.5 list-disc list-inside text-left max-w-lg mx-auto">
                {paper.general_instructions.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ul>
            )}
          </div>

          {/* PART I — MCQs */}
          {paper.part_1_mcqs && paper.part_1_mcqs.length > 0 && (
            <div className="clay-cushion clay-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dp-color-ink)]/10 pb-2">
                <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">
                  Part I — Multiple Choice Questions
                </h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                  {paper.part_1_mcqs.length} × 1 = {paper.part_1_mcqs.length} Marks
                </span>
              </div>
              <p className="text-[10px] text-[var(--dp-color-ink-secondary)] -mt-2">Choose the correct answer. All questions are compulsory.</p>
              {paper.part_1_mcqs.map((q, idx) => (
                <div key={q.q_no} className="space-y-1.5">
                  <p className="text-xs font-bold text-[var(--dp-color-ink)]">{q.q_no}. {q.question}</p>
                  <div className="grid grid-cols-2 gap-1 pl-3">
                    {(q.options || []).map((opt, oi) => {
                      const labels = ['(a)', '(b)', '(c)', '(d)'];
                      const isCorrect = showAnswers && opt === q.answer;
                      return (
                        <span
                          key={oi}
                          className={`text-[11px] px-2 py-0.5 rounded-lg transition-colors ${
                            isCorrect
                              ? 'bg-green-200/60 text-green-800 font-bold'
                              : 'text-[var(--dp-color-ink-secondary)]'
                          }`}
                        >
                          {labels[oi]} {opt}
                        </span>
                      );
                    })}
                  </div>
                  {showAnswers && q.explanation && (
                    <p className="text-[10px] text-[var(--dp-color-ink-secondary)] pl-3 italic">💡 {q.explanation}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* PART II — Short Answer */}
          {paper.part_2_short && paper.part_2_short.length > 0 && (
            <div className="clay-cushion clay-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dp-color-ink)]/10 pb-2">
                <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">
                  Part II — Short Answer Questions
                </h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                  2 Marks Each
                </span>
              </div>
              <p className="text-[10px] text-[var(--dp-color-ink-secondary)] -mt-2">Answer any 6 out of 9 questions. Question {paper.part_2_short[paper.part_2_short.length - 1]?.q_no} is compulsory.</p>
              {paper.part_2_short.map(q => (
                <div key={q.q_no} className="space-y-1">
                  <p className="text-xs font-bold text-[var(--dp-color-ink)]">{q.q_no}. {q.question} <span className="text-[9px] font-normal text-[var(--dp-color-ink-secondary)]">({q.marks} marks)</span></p>
                  {showAnswers && q.key_points && q.key_points.length > 0 && (
                    <ul className="text-[10px] text-[var(--dp-color-ink-secondary)] pl-4 list-disc space-y-0.5">
                      {q.key_points.map((kp, ki) => <li key={ki}>{kp}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* PART III — Brief Derivations */}
          {paper.part_3_brief && paper.part_3_brief.length > 0 && (
            <div className="clay-cushion clay-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dp-color-ink)]/10 pb-2">
                <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">
                  Part III — Brief Explanation &amp; Derivations
                </h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                  3 Marks Each
                </span>
              </div>
              <p className="text-[10px] text-[var(--dp-color-ink-secondary)] -mt-2">Answer any 6 out of 9 questions.</p>
              {paper.part_3_brief.map(q => (
                <div key={q.q_no} className="space-y-1">
                  <p className="text-xs font-bold text-[var(--dp-color-ink)]">{q.q_no}. {q.question} <span className="text-[9px] font-normal text-[var(--dp-color-ink-secondary)]">({q.marks} marks)</span></p>
                  {showAnswers && q.key_points && q.key_points.length > 0 && (
                    <ul className="text-[10px] text-[var(--dp-color-ink-secondary)] pl-4 list-disc space-y-0.5">
                      {q.key_points.map((kp, ki) => <li key={ki}>{kp}</li>)}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* PART IV — Long Essays */}
          {paper.part_4_long && paper.part_4_long.length > 0 && (
            <div className="clay-cushion clay-shadow space-y-4">
              <div className="flex items-center justify-between border-b border-[var(--dp-color-ink)]/10 pb-2">
                <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">
                  Part IV — Long Essays (Either / Or)
                </h3>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)]">
                  5 Marks Each
                </span>
              </div>
              <p className="text-[10px] text-[var(--dp-color-ink-secondary)] -mt-2">Answer all 5 questions choosing either (a) or (b).</p>
              {paper.part_4_long.map(q => (
                <div key={q.q_no} className="space-y-1.5 border-l-2 border-[var(--dp-color-accent)] pl-3">
                  <p className="text-[10px] font-black text-[var(--dp-color-ink)] uppercase tracking-wider">Question {q.q_no}</p>
                  <p className="text-xs text-[var(--dp-color-ink)]">(a) {q.option_a}</p>
                  <p className="text-[10px] text-center font-bold text-[var(--dp-color-ink-secondary)]">— OR —</p>
                  <p className="text-xs text-[var(--dp-color-ink)]">(b) {q.option_b}</p>
                  {showAnswers && q.breakdown && (
                    <p className="text-[10px] text-[var(--dp-color-ink-secondary)] italic">📋 Marks: {q.breakdown}</p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Footer */}
          <div className="text-center py-2">
            <p className="text-[10px] text-[var(--dp-color-ink-secondary)] font-bold uppercase tracking-widest">— End of Question Paper —</p>
            <p className="text-[9px] text-[var(--dp-color-ink-secondary)] mt-0.5">Exam ID: {result?.exam_id}</p>
          </div>
        </div>
      )}
    </div>
  );
}
