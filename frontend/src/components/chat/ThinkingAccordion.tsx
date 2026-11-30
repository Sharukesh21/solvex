'use client';

import { useState } from 'react';

interface ThinkingAccordionProps {
  thought: string;
  isStreaming?: boolean;
}

export function ThinkingAccordion({ thought, isStreaming }: ThinkingAccordionProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (!thought || !thought.trim()) return null;

  return (
    <div className="mb-3 w-full">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-lg border border-[rgba(56,49,57,0.1)] hover:bg-[rgba(56,49,57,0.04)] text-[var(--dp-color-ink-secondary)] transition-all cursor-pointer select-none"
        style={{
          background: 'rgba(255,255,255,0.4)',
          backdropFilter: 'blur(4px)',
        }}
      >
        <span className="flex h-2 w-2 relative">
          {isStreaming ? (
            <>
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </>
          ) : (
            <span className="inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          )}
        </span>
        <span className="font-semibold text-[var(--dp-color-ink)]">
          {isStreaming ? 'Thinking...' : 'Reasoning Process'}
        </span>
        <span className="text-[11px] opacity-70">
          {isOpen ? '▲ Hide' : '▼ Show derivation logic'}
        </span>
      </button>

      {isOpen && (
        <div
          className="mt-2 p-3.5 rounded-xl border border-[rgba(56,49,57,0.08)] text-xs text-[var(--dp-color-ink)] leading-relaxed space-y-1.5"
          style={{
            background: 'rgba(248, 249, 250, 0.85)',
            boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.02)',
            fontFamily: 'monospace',
          }}
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--dp-color-ink-secondary)] mb-1">
            Physical Principles & Dimensional Checks:
          </div>
          <div className="whitespace-pre-wrap font-sans text-xs">
            {thought.trim()}
          </div>
        </div>
      )}
    </div>
  );
}
