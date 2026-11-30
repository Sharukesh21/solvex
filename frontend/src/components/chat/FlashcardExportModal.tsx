'use client';

import { useState } from 'react';

interface FlashcardExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  content: string;
}

export function FlashcardExportModal({ isOpen, onClose, title, content }: FlashcardExportModalProps) {
  const [downloaded, setDownloaded] = useState(false);

  if (!isOpen) return null;

  // Extract clean summary points from message
  const lines = content.split('\n').filter(l => l.trim().length > 0);
  const cleanTitle = title || 'Physics Concept Study Card';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden border border-gray-200 animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-emerald-600 to-teal-700 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-lg">📇</span>
            <span className="font-bold text-sm tracking-wide">High-Yield Physics Flashcard</span>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white text-sm font-bold p-1 rounded-md"
          >
            ✕
          </button>
        </div>

        {/* Card Body */}
        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto print:max-h-none text-[var(--dp-color-ink)]" id="flashcard-printable">
          <div className="border-b border-gray-100 pb-3">
            <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              TN State Board Physics · Quick Review
            </span>
            <h2 className="text-xl font-black mt-2 text-gray-900">{cleanTitle}</h2>
          </div>

          <div className="text-xs leading-relaxed space-y-2 text-gray-700">
            {lines.slice(0, 8).map((line, idx) => (
              <p key={idx} className="break-words">
                {line.replace(/<thought>[\s\S]*?<\/thought>/g, '').replace(/<followups>[\s\S]*?<\/followups>/g, '')}
              </p>
            ))}
          </div>

          <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/60 text-xs text-amber-900 flex items-start gap-2">
            <span className="text-amber-600 font-bold">💡</span>
            <span>Always convert quantities to standard SI units before applying formulas in board evaluations.</span>
          </div>
        </div>

        {/* Action Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-100 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 rounded-lg"
          >
            Close
          </button>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="px-4 py-2 text-xs font-bold bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center gap-1.5 shadow-xs"
            >
              <span>🖨️ Print / Save as PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
