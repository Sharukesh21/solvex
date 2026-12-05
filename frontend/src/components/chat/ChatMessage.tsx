'use client';
import { Message } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { useState, useMemo } from 'react';
import { InteractiveCalculatorCard, InteractiveLabLaunchCard } from './InteractiveAiWidgets';
import { ThinkingAccordion } from './ThinkingAccordion';
import { FollowUpChips } from './FollowUpChips';
import { PhysicsDiagramRenderer } from './PhysicsDiagramRenderer';
import { FlashcardExportModal } from './FlashcardExportModal';
import { PythonCodeRunner } from './PythonCodeRunner';

interface ChatMessageProps {
  message: Message;
  onSpeak?: (text: string) => void;
  onSelectPrompt?: (prompt: string) => void;
  onEditPrompt?: (newPrompt: string) => void;
  isStreaming?: boolean;
}

export function ChatMessage({ message, onSpeak, onSelectPrompt, onEditPrompt, isStreaming }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);
  const [showFlashcard, setShowFlashcard] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(message.content);

  // Extract <thought>...</thought> reasoning block
  const { thought, cleanContent, followups } = useMemo(() => {
    let raw = message.content || '';
    let extractedThought = '';
    let extractedFollowups: string[] = [];

    // Parse <thought>
    const thoughtMatch = raw.match(/<thought>([\s\S]*?)<\/thought>/);
    if (thoughtMatch) {
      extractedThought = thoughtMatch[1];
      raw = raw.replace(thoughtMatch[0], '');
    } else if (raw.includes('<thought>')) {
      // Unfinished streaming thought
      const parts = raw.split('<thought>');
      if (parts.length > 1) {
        extractedThought = parts[1];
        raw = parts[0];
      }
    }

    // Parse <followups>
    const followupsMatch = raw.match(/<followups>([\s\S]*?)<\/followups>/);
    if (followupsMatch) {
      try {
        extractedFollowups = JSON.parse(followupsMatch[1]);
      } catch {
        // Fallback comma split
        extractedFollowups = followupsMatch[1].replace(/[\[\]"]/g, '').split(',').map(s => s.trim()).filter(Boolean);
      }
      raw = raw.replace(followupsMatch[0], '');
    }

    return {
      thought: extractedThought,
      cleanContent: raw.trim(),
      followups: extractedFollowups,
    };
  }, [message.content]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(cleanContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleSpeak = () => {
    if (onSpeak) { onSpeak(cleanContent); return; }
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const cleanText = cleanContent.replace(/[*#_`$]/g, '').slice(0, 500);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'} mb-6 group`}>
      {/* AI Sparkle Badge */}
      {!isUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs mr-3.5 flex-shrink-0 mt-0.5 font-bold shadow-sm select-none"
          style={{
            background: 'linear-gradient(135deg, #10a37f 0%, #0d8a6c 100%)',
            color: '#ffffff',
          }}
          aria-hidden
        >
          ✦
        </div>
      )}

      {/* Message Content Container */}
      <div
        className={`relative ${
          isUser
            ? 'max-w-[80%] rounded-2xl px-4 py-2.5 shadow-sm text-sm'
            : 'w-full max-w-full text-base'
        }`}
        style={{
          background: isUser ? 'var(--dp-color-accent)' : 'transparent',
          color: 'var(--dp-color-ink)',
          fontFamily: 'var(--dp-typography-face)',
        }}
      >
        {!isUser ? (
          <div className="space-y-3">
            {/* Thinking / Reasoning Accordion (o3 / Gemini 2.5 Style) */}
            {thought && (
              <ThinkingAccordion thought={thought} isStreaming={isStreaming && !cleanContent} />
            )}

            {/* Markdown content with modern typography like ChatGPT & Gemini */}
            <div
              className="prose prose-base max-w-none leading-relaxed break-words"
              style={{
                color: 'var(--dp-color-ink)',
                lineHeight: '1.75',
                letterSpacing: '-0.01em',
                '--tw-prose-body': 'var(--dp-color-ink)',
                '--tw-prose-headings': 'var(--dp-color-ink)',
                '--tw-prose-bold': 'var(--dp-color-ink)',
                '--tw-prose-code': 'var(--dp-color-ink)',
              } as React.CSSProperties}
            >
              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                {cleanContent}
              </ReactMarkdown>
            </div>

            {/* Smart 2D Physics Vector Diagrams */}
            {(cleanContent.toLowerCase().includes('incline') || cleanContent.toLowerCase().includes('free body') || cleanContent.toLowerCase().includes('fbd')) && (
              <PhysicsDiagramRenderer type="free-body" />
            )}
            {(cleanContent.toLowerCase().includes('collision') || (cleanContent.toLowerCase().includes('momentum') && cleanContent.toLowerCase().includes('mass'))) && (
              <PhysicsDiagramRenderer type="momentum-collision" />
            )}

            {/* Python Physics Code Sandbox (Pillar 7) */}
            {(cleanContent.includes('```python') || cleanContent.toLowerCase().includes('simulate in python') || cleanContent.toLowerCase().includes('def ')) && (
              <PythonCodeRunner
                code={
                  cleanContent.includes('```python')
                    ? cleanContent.split('```python')[1].split('```')[0]
                    : `# Numerical verification for physics law\nimport numpy as np\n\nm, v = 10.0, 5.0  # kg, m/s\np = m * v\nprint(f"Verified Momentum p = {p} kg m/s")`
                }
              />
            )}

            {/* Smart Micro-Generative Widgets detected from AI Output */}
            {cleanContent.toLowerCase().includes('parallel') && cleanContent.toLowerCase().includes('resistor') && (
              <div className="pt-2">
                <InteractiveCalculatorCard
                  title="Parallel Resistance Dynamic Calculator"
                  formula="1/R_eq = 1/R₁ + 1/R₂"
                  variables={[
                    { name: 'Resistor 1', symbol: 'R1', defaultVal: 6, unit: 'Ω', min: 1, max: 50 },
                    { name: 'Resistor 2', symbol: 'R2', defaultVal: 3, unit: 'Ω', min: 1, max: 50 },
                  ]}
                  compute={(v) => ({
                    result: (v.R1 * v.R2) / (v.R1 + v.R2),
                    unit: 'Ω',
                    steps: [`R_eq = (${v.R1} × ${v.R2}) / (${v.R1} + ${v.R2})`, `R_eq = ${v.R1 * v.R2} / ${v.R1 + v.R2}`]
                  })}
                />
              </div>
            )}

            {(cleanContent.toLowerCase().includes('solenoid') || cleanContent.toLowerCase().includes('biot-savart')) && (
              <div className="pt-2">
                <InteractiveLabLaunchCard
                  labId="solenoid-biot-savart"
                  labTitle="Class 10 Solenoid Biot-Savart Workbench"
                  category="ELECTROMAGNETISM"
                  suggestedAction="Adjust DC current and traverse the Hall sensor along the axis in real-time."
                />
              </div>
            )}

            {/* Contextual Follow-Up Action Chips */}
            {followups && followups.length > 0 && onSelectPrompt && (
              <FollowUpChips chips={followups} onSelect={onSelectPrompt} />
            )}

            {/* Source tag & Action Bar */}
            <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-[rgba(56,49,57,0.06)] text-xs text-[var(--dp-color-ink-secondary)]">
              <div>
                {message.sources && message.sources.length > 0 && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md"
                    style={{
                      background: 'rgba(56,49,57,0.05)',
                      color: 'var(--dp-color-ink)',
                    }}
                  >
                    📚 Class {message.sources[0]?.Class} · {message.sources[0]?.['Chapter Name']}
                  </span>
                )}
              </div>

              {/* Action buttons (Copy, Read aloud, Export Flashcard) */}
              <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => setShowFlashcard(true)}
                  title="Export to Revision Flashcard / PDF"
                  className="p-1.5 rounded-md hover:bg-[rgba(56,49,57,0.06)] transition-colors text-xs flex items-center gap-1 cursor-pointer"
                >
                  <span>📇 Flashcard</span>
                </button>
                <button
                  onClick={handleSpeak}
                  title="Read aloud"
                  className="p-1.5 rounded-md hover:bg-[rgba(56,49,57,0.06)] transition-colors text-xs flex items-center gap-1 cursor-pointer"
                  aria-label="Read aloud"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072M18.364 5.636a9 9 0 010 12.728M11 5L6 9H2v6h4l5 4V5z" />
                  </svg>
                  <span>Listen</span>
                </button>
                <button
                  onClick={handleCopy}
                  title="Copy answer"
                  className="p-1.5 rounded-md hover:bg-[rgba(56,49,57,0.06)] transition-colors text-xs flex items-center gap-1 cursor-pointer"
                  aria-label="Copy answer"
                >
                  {copied ? (
                    <>
                      <span className="text-emerald-600 font-semibold">✓</span>
                      <span className="text-emerald-600 font-medium">Copied</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      <span>Copy</span>
                    </>
                  )}
                </button>
                <button
                  onClick={async () => {
                    try {
                      await fetch('/api/chat/feedback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ rating: 'up' }),
                      });
                    } catch {}
                  }}
                  title="Helpful"
                  className="px-2 py-1 text-xs rounded-lg hover:bg-emerald-50 text-gray-500 hover:text-emerald-700 transition"
                >
                  👍
                </button>
                <button
                  onClick={async () => {
                    try {
                      await fetch('/api/chat/feedback', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ rating: 'down' }),
                      });
                    } catch {}
                  }}
                  title="Needs improvement"
                  className="px-2 py-1 text-xs rounded-lg hover:bg-rose-50 text-gray-500 hover:text-rose-700 transition"
                >
                  👎
                </button>
              </div>
            </div>

            {/* Flashcard Export Modal */}
            <FlashcardExportModal
              isOpen={showFlashcard}
              onClose={() => setShowFlashcard(false)}
              title="Physics Core Concept Revision"
              content={cleanContent}
            />
          </div>
        ) : (
          <div>
            {isEditing ? (
              <div className="space-y-2">
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  className="w-full p-2 text-sm bg-white/90 border border-gray-300 rounded-xl focus:outline-none resize-none"
                  rows={2}
                />
                <div className="flex items-center justify-end gap-2 text-xs">
                  <button
                    onClick={() => setIsEditing(false)}
                    className="px-2.5 py-1 text-gray-500 hover:text-gray-800"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setIsEditing(false);
                      if (onEditPrompt && editText.trim()) {
                        onEditPrompt(editText.trim());
                      }
                    }}
                    className="px-3 py-1 bg-gray-900 text-white font-bold rounded-lg hover:bg-gray-800"
                  >
                    Save & Submit
                  </button>
                </div>
              </div>
            ) : (
              <div className="relative group/user">
                <p className="leading-relaxed font-medium">
                  {message.content}
                </p>
                {onEditPrompt && (
                  <button
                    onClick={() => {
                      setEditText(message.content);
                      setIsEditing(true);
                    }}
                    className="absolute -left-7 top-0 text-gray-400 hover:text-gray-700 opacity-0 group-hover/user:opacity-100 transition p-1 text-xs"
                    title="Edit question"
                  >
                    ✎
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-xs ml-3 flex-shrink-0 mt-0.5 shadow-sm"
          style={{
            background: 'var(--dp-color-surface-support)',
            color: 'var(--dp-color-ink)',
          }}
          aria-hidden
        >
          👤
        </div>
      )}
    </div>
  );
}
