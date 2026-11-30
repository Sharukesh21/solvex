'use client';

interface FollowUpChipsProps {
  chips: string[];
  onSelect: (prompt: string) => void;
}

export function FollowUpChips({ chips, onSelect }: FollowUpChipsProps) {
  if (!chips || chips.length === 0) return null;

  return (
    <div className="mt-3.5 pt-2 border-t border-[rgba(56,49,57,0.06)] flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-semibold text-[var(--dp-color-ink-secondary)] flex items-center gap-1 select-none mr-1">
        <span>Suggested:</span>
      </span>
      {chips.map((chip, idx) => (
        <button
          key={idx}
          type="button"
          onClick={() => onSelect(chip)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border border-[rgba(56,49,57,0.12)] hover:border-emerald-500 hover:text-emerald-700 bg-white/70 hover:bg-white text-[var(--dp-color-ink)] shadow-xs transition-all cursor-pointer group text-left"
        >
          <span className="text-emerald-500 font-bold group-hover:translate-x-0.5 transition-transform">→</span>
          <span>{chip}</span>
        </button>
      ))}
    </div>
  );
}
