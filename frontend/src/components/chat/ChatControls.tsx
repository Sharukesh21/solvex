export const MODES = [
  { id: 'learn',     label: 'Learn',     icon: '📖' },
  { id: 'revision',  label: 'Revision',  icon: '📝' },
  { id: 'formula',   label: 'Formula',   icon: '🧮' },
  { id: 'numerical', label: 'Numerical', icon: '🔢' },
  { id: 'quiz',      label: 'Quiz',      icon: '❓' },
  { id: 'lab',       label: 'Lab',       icon: '🔬' },
];

interface ChatControlsProps {
  studentClass: number | null;
  setStudentClass: (val: number | null) => void;
  language: string;
  setLanguage: (val: string) => void;
  mode: string;
  setMode: (val: string) => void;
}

export function ChatControls({
  studentClass, setStudentClass,
  language, setLanguage,
  mode, setMode,
}: ChatControlsProps) {
  return (
    <div
      className="px-4 py-3 flex flex-wrap gap-3 items-center"
      style={{
        background: 'var(--dp-color-surface)',
        borderBottom: '1px solid rgba(56,49,57,0.09)',
        boxShadow: '0 2px 10px -4px rgba(56,49,57,0.09)',
        fontFamily: 'var(--dp-typography-face)',
      }}
    >
      {/* Class selector */}
      <label className="sr-only" htmlFor="chat-class-select">Class</label>
      <select
        id="chat-class-select"
        value={studentClass ?? ''}
        onChange={e => setStudentClass(e.target.value ? Number(e.target.value) : null)}
        className="clay-select"
      >
        <option value="">All Classes</option>
        {[9, 10, 11, 12].map(c => (
          <option key={c} value={c}>Class {c}</option>
        ))}
      </select>

      {/* Language */}
      <label className="sr-only" htmlFor="chat-lang-select">Language</label>
      <select
        id="chat-lang-select"
        value={language}
        onChange={e => setLanguage(e.target.value)}
        className="clay-select"
      >
        <option value="english">English</option>
        <option value="tamil">Tamil</option>
        <option value="tanglish">Tanglish</option>
      </select>

      {/* Mode selector */}
      <div className="flex gap-1.5 flex-wrap" role="group" aria-label="AI mode">
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            aria-pressed={mode === m.id}
            className="text-xs font-semibold transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
            style={{
              borderRadius: 'var(--dp-radius-control)',
              padding: '0.35em 0.9em',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--dp-typography-face)',
              background: mode === m.id ? 'var(--dp-color-accent)' : 'var(--dp-color-ground)',
              color: 'var(--dp-color-ink)',
              boxShadow: mode === m.id
                ? '0 4px 12px -3px rgba(56,49,57,0.18), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)'
                : 'inset 1px 1px 3px rgba(255,255,255,0.55), inset -1px -1px 2px rgba(56,49,57,0.07)',
              transition: 'all 180ms ease',
            }}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
