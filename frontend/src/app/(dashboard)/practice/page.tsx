'use client';

import { useState } from 'react';
import Link from 'next/link';

export default function PracticePage() {
  const [activeTab, setActiveTab] = useState<'quiz' | 'formulas' | 'pyq'>('quiz');
  const [selectedClass, setSelectedClass] = useState<number>(10);
  const [quizRunning, setQuizRunning] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const sampleQuestions = [
    {
      q: "According to Ohm's law, what is the mathematical relationship between potential difference (V), current (I), and resistance (R)?",
      options: ["V = I × R", "V = I / R", "V = I² × R", "V = R / I"],
      ans: 0,
      exp: "Ohm's Law states that at constant temperature, current through a conductor is directly proportional to potential difference: V = I × R."
    },
    {
      q: "What is the SI unit of electric power?",
      options: ["Joule (J)", "Watt (W)", "Ampere (A)", "Ohm (Ω)"],
      ans: 1,
      exp: "Electric power is the rate at which electrical energy is consumed, measured in Watts (1 W = 1 Joule/second)."
    },
    {
      q: "When two resistors of 6 Ω and 3 Ω are connected in parallel, what is their equivalent resistance?",
      options: ["9 Ω", "4.5 Ω", "2 Ω", "18 Ω"],
      ans: 2,
      exp: "1/Rp = 1/R1 + 1/R2 = 1/6 + 1/3 = 3/6 = 1/2. Therefore Rp = 2 Ω."
    }
  ];

  return (
    <div className="flex-1 p-6 md:p-8 space-y-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="relative rounded-3xl overflow-hidden liquid-glass p-6 md:p-8 border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-white/10 text-amber-300 text-[10px] font-mono uppercase tracking-wider mb-1">
            Exam Prep Engine
          </div>
          <h1 className="text-xl md:text-3xl font-black text-white tracking-tight">
            🎯 Practice, Formula Matrix & Revision
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-0.5">
            Targeted drills, formula derivation sheets, and previous board exam papers.
          </p>
        </div>

        {/* Class Filter Selector */}
        <div className="flex items-center gap-1.5 bg-slate-900/80 p-1 rounded-2xl border border-white/10 backdrop-blur-xl">
          {[6, 7, 8, 9, 10, 11, 12].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedClass(c)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedClass === c
                  ? 'liquid-glass-button text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              Class {c}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-white/10 pb-3">
        {[
          { id: 'quiz', label: 'Interactive Quiz Drills', icon: '⚡' },
          { id: 'formulas', label: 'Formula Sheet Matrix', icon: '🧮' },
          { id: 'pyq', label: 'Previous Year Question Papers', icon: '📜' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-950/40 border border-white/20'
                : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
            }`}
          >
            <span>{tab.icon}</span>
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Main Tab Content */}
      <div className="liquid-glass rounded-3xl p-6 md:p-8 border border-white/10 min-h-[420px]">
        {activeTab === 'quiz' && (
          <div className="space-y-6">
            {!quizRunning ? (
              <div className="max-w-xl space-y-4">
                <span className="text-xs font-mono text-amber-400 uppercase font-semibold">
                  Board Quiz Calibration: Class {selectedClass}
                </span>
                <h2 className="text-2xl font-extrabold text-white">
                  Ready to test your Class {selectedClass} Physics mastery?
                </h2>
                <p className="text-slate-300 text-xs md:text-sm leading-relaxed">
                  Generates multiple-choice problem sets directly from the official State Board textbook repository.
                </p>
                <div className="pt-2 flex gap-3">
                  <button
                    onClick={() => {
                      setQuizRunning(true);
                      setCurrentQ(0);
                      setScore(0);
                      setSelectedOption(null);
                    }}
                    className="liquid-glass-button px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-lg"
                  >
                    Start Class {selectedClass} Drill →
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-5 max-w-2xl">
                <div className="flex items-center justify-between text-xs font-mono text-slate-400 pb-2 border-b border-white/10">
                  <span>Question {currentQ + 1} of {sampleQuestions.length}</span>
                  <span className="text-amber-400">Score: {score}</span>
                </div>

                <h3 className="text-base font-bold text-white">
                  {sampleQuestions[currentQ].q}
                </h3>

                <div className="space-y-2 pt-2">
                  {sampleQuestions[currentQ].options.map((opt, i) => {
                    const isPicked = selectedOption === i;
                    return (
                      <button
                        key={i}
                        onClick={() => setSelectedOption(i)}
                        className={`w-full text-left p-3.5 rounded-xl text-xs font-medium border transition-all ${
                          isPicked
                            ? 'bg-amber-600/30 border-amber-500 text-amber-200'
                            : 'bg-white/[0.03] hover:bg-white/[0.08] border-white/5 text-slate-300'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>

                <div className="pt-4 flex justify-between items-center">
                  <button
                    onClick={() => setQuizRunning(false)}
                    className="text-xs text-slate-500 hover:text-slate-300"
                  >
                    Quit Drill
                  </button>

                  <button
                    disabled={selectedOption === null}
                    onClick={() => {
                      if (selectedOption === sampleQuestions[currentQ].ans) {
                        setScore(score + 1);
                      }
                      if (currentQ < sampleQuestions.length - 1) {
                        setCurrentQ(currentQ + 1);
                        setSelectedOption(null);
                      } else {
                        alert(`Drill complete! Your score: ${score + (selectedOption === sampleQuestions[currentQ].ans ? 1 : 0)} / ${sampleQuestions.length}`);
                        setQuizRunning(false);
                      }
                    }}
                    className="liquid-glass-button px-5 py-2 rounded-xl text-xs font-bold text-white disabled:opacity-40"
                  >
                    {currentQ === sampleQuestions.length - 1 ? 'Finish Drill' : 'Next Question →'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'formulas' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">
              Class {selectedClass} Formula Matrix
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-mono">
              {[
                { name: "Ohm's Law", eq: "V = I × R", units: "Volts (V)" },
                { name: "Joule's Heating", eq: "H = I² × R × t", units: "Joules (J)" },
                { name: "Electric Power", eq: "P = V × I = I²R = V²/R", units: "Watts (W)" },
                { name: "Coulomb's Law", eq: "F = (k |q1 q2|) / r²", units: "Newtons (N)" },
              ].map((f, i) => (
                <div key={i} className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 space-y-1">
                  <p className="text-[11px] font-sans font-bold text-slate-400 uppercase">{f.name}</p>
                  <p className="text-cyan-300 text-sm font-bold">{f.eq}</p>
                  <p className="text-[10px] text-slate-500 font-sans">Units: {f.units}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'pyq' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-white">
              Official State Board PYQ Archive (Class {selectedClass})
            </h2>
            <div className="space-y-2.5">
              {[
                { year: "March 2024", title: "Public Examination Physics Question Paper (Code: 1045)" },
                { year: "July 2023", title: "Supplementary Examination Physics Theory & Numericals" },
                { year: "March 2023", title: "Annual State Board Physics Examination with Solution Key" },
              ].map((p, i) => (
                <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/[0.03] border border-white/5 hover:border-white/15 transition">
                  <div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/10 text-amber-300">
                      {p.year}
                    </span>
                    <p className="text-xs font-semibold text-slate-200 mt-1">{p.title}</p>
                  </div>
                  <Link
                    href={`/chat?mode=learn&class=${selectedClass}&chapter=${encodeURIComponent(p.title)}`}
                    className="text-xs font-bold text-indigo-400 hover:text-indigo-300"
                  >
                    Solve with AI →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
