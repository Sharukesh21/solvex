'use client';

import React, { useState } from 'react';
import { Award, CheckCircle2, XCircle, HelpCircle, X, Sparkles, Loader2, AlertTriangle } from 'lucide-react';

export interface VivaQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

interface VivaModalProps {
  labTitle: string;
  category: string;
  questions: VivaQuestion[];
  isOpen: boolean;
  onClose: () => void;
  onComplete?: (score: number, total: number) => void;
  // AI Coach props
  aiMode?: boolean;
  loadingNextQuestion?: boolean;
  aiError?: string | null;
  onRequestNextQuestion?: () => void;
  onRecordAnswer?: (question: string, correct: boolean) => void;
}

export function VivaVoceModal({
  labTitle,
  category,
  questions,
  isOpen,
  onClose,
  onComplete,
  aiMode = false,
  loadingNextQuestion = false,
  aiError = null,
  onRequestNextQuestion,
  onRecordAnswer,
}: VivaModalProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<Set<number>>(new Set());
  const [allSubmitted, setAllSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (submittedQuestions.has(qIdx) || allSubmitted) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
  };

  const handleSubmitSingle = (qIdx: number) => {
    const q = questions[qIdx];
    if (!q) return;
    const userAnswer = selectedAnswers[qIdx];
    if (userAnswer === undefined) return;
    const correct = userAnswer === q.correctIndex;

    setSubmittedQuestions((prev) => new Set([...prev, qIdx]));
    onRecordAnswer?.(q.question, correct);
  };

  const calculateScore = () => {
    let score = 0;
    questions.forEach((q, idx) => {
      if (selectedAnswers[idx] === q.correctIndex) score++;
    });
    return score;
  };

  const handleSubmitAll = () => {
    setAllSubmitted(true);
    const score = calculateScore();
    onComplete?.(score, questions.length);
  };

  const handleReset = () => {
    setSelectedAnswers({});
    setSubmittedQuestions(new Set());
    setAllSubmitted(false);
  };

  const score = calculateScore();
  const percentage = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
  const allAnswered = questions.length > 0 && Object.keys(selectedAnswers).length === questions.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
      <div
        className="clay-tray w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        style={{ borderRadius: 'var(--dp-radius-tray)', background: 'var(--dp-color-surface)' }}
      >
        {/* Header */}
        <div className="p-5 flex items-center justify-between shrink-0" style={{ borderBottom: '2px solid rgba(56, 49, 57, 0.08)' }}>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1"
                style={{ background: aiMode ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'var(--dp-color-surface-warm)', color: aiMode ? '#fff' : 'var(--dp-color-ink)' }}
              >
                {aiMode && <Sparkles className="w-3 h-3" />}
                {aiMode ? 'AI ADAPTIVE VIVA COACH' : 'VIVA VOCE EXAMINATION'}
              </span>
              <span className="text-[11px] font-semibold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                {category}
              </span>
            </div>
            <h2 className="text-lg font-black tracking-tight" style={{ color: 'var(--dp-color-ink)' }}>
              {labTitle} — Practical Viva
            </h2>
          </div>
          <button onClick={onClose} className="p-2 rounded-full" style={{ background: 'var(--dp-color-ground)', color: 'var(--dp-color-ink)' }}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Question list */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          {questions.length === 0 && !loadingNextQuestion && !aiError && (
            <div className="text-center py-12 text-sm" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              {aiMode ? 'Click "Generate First Question" to begin adaptive viva.' : 'No questions available.'}
            </div>
          )}

          {aiError && (
            <div className="flex items-start gap-2 p-4 rounded-2xl bg-rose-50 text-rose-700 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>AI error: {aiError}. Check that GEMINI_API_KEY is set in .env.local</span>
            </div>
          )}

          {questions.map((q, qIdx) => {
            const userAnswer = selectedAnswers[qIdx];
            const isSubmitted = submittedQuestions.has(qIdx) || allSubmitted;

            return (
              <div
                key={qIdx}
                className="p-5 rounded-3xl space-y-3"
                style={{
                  background: 'var(--dp-color-ground)',
                  boxShadow: 'inset 1px 1px 3px rgba(255,255,255,0.8), inset -1px -1px 3px rgba(56,49,57,0.05)',
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="text-xs font-bold leading-relaxed" style={{ color: 'var(--dp-color-ink)' }}>
                    Q{qIdx + 1}. {q.question}
                  </span>
                  {isSubmitted && (
                    <span className="shrink-0">
                      {userAnswer === q.correctIndex
                        ? <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                        : <XCircle className="w-5 h-5 text-rose-500" />}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = userAnswer === optIdx;
                    let optBg = 'var(--dp-color-surface)';
                    if (isSubmitted) {
                      if (optIdx === q.correctIndex) optBg = '#d1fae5';
                      else if (isSelected && optIdx !== q.correctIndex) optBg = '#ffe4e6';
                    } else if (isSelected) {
                      optBg = 'var(--dp-color-accent)';
                    }

                    return (
                      <button
                        key={optIdx}
                        onClick={() => handleSelect(qIdx, optIdx)}
                        disabled={isSubmitted}
                        className="w-full text-left p-3.5 rounded-2xl text-xs font-medium transition-all flex items-center justify-between"
                        style={{
                          background: optBg,
                          color: 'var(--dp-color-ink)',
                          boxShadow: isSelected
                            ? '0 3px 8px -1px rgba(56,49,57,0.15), inset 1px 1px 2px rgba(255,255,255,0.8)'
                            : '0 2px 5px rgba(56,49,57,0.06)',
                        }}
                      >
                        <span>{opt}</span>
                        {isSelected && !isSubmitted && (
                          <span className="w-2.5 h-2.5 rounded-full" style={{ background: 'var(--dp-color-ink)' }} />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Per-question submit in AI mode */}
                {aiMode && !isSubmitted && userAnswer !== undefined && (
                  <button
                    onClick={() => handleSubmitSingle(qIdx)}
                    className="mt-2 px-4 py-1.5 rounded-xl text-[11px] font-bold"
                    style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff' }}
                  >
                    Submit Answer
                  </button>
                )}

                {isSubmitted && (
                  <div className="p-3 rounded-2xl text-[11px] mt-2 flex items-start gap-2" style={{ background: 'var(--dp-color-surface-warm)' }}>
                    <HelpCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      <strong>Explanation:</strong> {q.explanation}
                    </span>
                  </div>
                )}
              </div>
            );
          })}

          {/* AI generating indicator */}
          {loadingNextQuestion && (
            <div className="flex items-center gap-2 p-4 rounded-2xl text-xs" style={{ background: 'var(--dp-color-ground)', color: 'var(--dp-color-ink-secondary)' }}>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating adaptive question based on your experiment parameters…</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 flex items-center justify-between shrink-0" style={{ borderTop: '2px solid rgba(56,49,57,0.08)' }}>
          {allSubmitted ? (
            <div className="flex items-center gap-3">
              <span className="text-xs font-extrabold" style={{ color: 'var(--dp-color-ink)' }}>
                Score: {score} / {questions.length} ({percentage}%)
              </span>
              <button onClick={handleReset} className="clay-btn clay-btn-surface px-4 py-1.5 text-xs font-bold">
                Retake
              </button>
            </div>
          ) : (
            <div className="text-xs font-semibold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              {aiMode ? `${questions.length} question${questions.length !== 1 ? 's' : ''} generated` : 'Answer all questions and submit for grading.'}
            </div>
          )}

          <div className="flex items-center gap-2">
            {aiMode && onRequestNextQuestion && (
              <button
                onClick={onRequestNextQuestion}
                disabled={loadingNextQuestion}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl disabled:opacity-50"
                style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff' }}
              >
                {loadingNextQuestion
                  ? <><Loader2 className="w-3 h-3 animate-spin" /> Generating…</>
                  : <><Sparkles className="w-3 h-3" /> Next AI Question</>
                }
              </button>
            )}
            {!aiMode && !allSubmitted && (
              <button
                onClick={handleSubmitAll}
                disabled={!allAnswered}
                className="clay-btn px-6 py-2 text-xs font-bold disabled:opacity-50"
              >
                Submit Answers
              </button>
            )}
            <button onClick={onClose} className="clay-btn clay-btn-surface px-4 py-2 text-xs font-bold">
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
