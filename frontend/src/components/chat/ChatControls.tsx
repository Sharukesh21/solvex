export const MODES = [
  { id: 'learn',     label: 'Learn',     icon: '📖', color: 'bg-blue-500' },
  { id: 'revision',  label: 'Revision',  icon: '📝', color: 'bg-green-500' },
  { id: 'formula',   label: 'Formula',   icon: '🧮', color: 'bg-purple-500' },
  { id: 'numerical', label: 'Numerical', icon: '🔢', color: 'bg-orange-500' },
  { id: 'quiz',      label: 'Quiz',      icon: '❓', color: 'bg-red-500' },
  { id: 'lab',       label: 'Lab',       icon: '🔬', color: 'bg-teal-500' },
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
  studentClass,
  setStudentClass,
  language,
  setLanguage,
  mode,
  setMode
}: ChatControlsProps) {
  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3 flex flex-wrap gap-3 items-center">
      {/* Class selector */}
      <select
        value={studentClass ?? ''}
        onChange={e => setStudentClass(e.target.value ? Number(e.target.value) : null)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      >
        <option value="">All Classes</option>
        {[9, 10, 11, 12].map(c => (
          <option key={c} value={c}>Class {c}</option>
        ))}
      </select>

      {/* Language */}
      <select
        value={language}
        onChange={e => setLanguage(e.target.value)}
        className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-indigo-500"
      >
        <option value="english">English</option>
        <option value="tamil">Tamil</option>
        <option value="tanglish">Tanglish</option>
      </select>

      {/* Mode selector */}
      <div className="flex gap-1.5 flex-wrap">
        {MODES.map(m => (
          <button
            key={m.id}
            onClick={() => setMode(m.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              mode === m.id
                ? `${m.color} text-white shadow-md scale-105`
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {m.icon} {m.label}
          </button>
        ))}
      </div>
    </div>
  );
}
