'use client';

import React, { useState } from 'react';

interface DrillQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
}

export default function ExamPredictorPage() {
  const [exam, setExam] = useState<'NEET' | 'JEE_MAIN'>('NEET');
  const [loading, setLoading] = useState(false);

  // Dynamic interactive student chapter mastery sliders
  const [mastery, setMastery] = useState<Record<string, number>>({
    'Optics': 65,
    'Current Electricity': 70,
    'Electrostatics': 85,
    'Mechanics': 55,
    'Modern Physics': 80,
    'Magnetism': 60,
    'Thermodynamics': 50
  });

  const [prediction, setPrediction] = useState<{
    target_exam: string;
    total_marks: number;
    predicted_score: number;
    predicted_percentile: number;
    readiness_index: number;
    high_yield_recommendations: Array<{ chapter: string; potential_gain?: number; marks_to_gain?: number; study_effort_hours?: number; urgency?: string; priority?: string; action?: string; roi_score?: number; weightage?: number; current_mastery?: number }>;
    [key: string]: unknown;
  }>({
    target_exam: 'NEET',
    total_marks: 180,
    predicted_score: 138.5,
    predicted_percentile: 94.6,
    readiness_index: 76.9,
    high_yield_recommendations: [
      { chapter: 'Optics', marks_to_gain: 8.2, study_effort_hours: 6.0, urgency: 'CRITICAL' },
      { chapter: 'Current Electricity', marks_to_gain: 5.4, study_effort_hours: 4.0, urgency: 'RECOMMENDED' },
      { chapter: 'Mechanics', marks_to_gain: 7.0, study_effort_hours: 5.2, urgency: 'RECOMMENDED' },
    ]
  });

  // Targeted Remedial Drill Modal State
  const [activeDrillChapter, setActiveDrillChapter] = useState<string | null>(null);
  const [drillQuestions, setDrillQuestions] = useState<DrillQuestion[]>([]);
  const [drillIndex, setDrillIndex] = useState(0);
  const [drillSelected, setDrillSelected] = useState<number | null>(null);
  const [drillScore, setDrillScore] = useState(0);
  const [drillFinished, setDrillFinished] = useState(false);

  const recalculatePrediction = async (targetExam: 'NEET' | 'JEE_MAIN', currentMastery: Record<string, number>) => {
    setLoading(true);
    setExam(targetExam);

    const chapterMasteryNormalized: Record<string, number> = {};
    const chapterRetention: Record<string, number> = {};
    Object.entries(currentMastery).forEach(([ch, val]) => {
      chapterMasteryNormalized[ch] = val / 100;
      chapterRetention[ch] = Math.min(100, val + 10);
    });

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/predictor/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_exam: targetExam,
          chapter_mastery: chapterMasteryNormalized,
          chapter_retention: chapterRetention
        })
      });

      if (res.ok) {
        const data = await res.json();
        setPrediction(data);
      } else {
        fallbackCalculation(targetExam, currentMastery);
      }
    } catch {
      fallbackCalculation(targetExam, currentMastery);
    } finally {
      setLoading(false);
    }
  };

  const fallbackCalculation = (targetExam: 'NEET' | 'JEE_MAIN', currentMastery: Record<string, number>) => {
    const totalPossible = targetExam === 'NEET' ? 180 : 100;
    const avgMastery = Object.values(currentMastery).reduce((a, b) => a + b, 0) / Object.values(currentMastery).length;
    const predicted = Number(((avgMastery / 100) * totalPossible).toFixed(1));
    const percentile = Number(Math.min(99.9, Math.max(10, avgMastery * 1.15)).toFixed(1));

    setPrediction({
      target_exam: targetExam,
      total_marks: totalPossible,
      predicted_score: predicted,
      predicted_percentile: percentile,
      readiness_index: Number(avgMastery.toFixed(1)),
      high_yield_recommendations: [
        { chapter: 'Optics', marks_to_gain: Number(((100 - (currentMastery['Optics'] || 60)) * 0.15).toFixed(1)), study_effort_hours: 5.5, urgency: 'CRITICAL' },
        { chapter: 'Mechanics', marks_to_gain: Number(((100 - (currentMastery['Mechanics'] || 50)) * 0.18).toFixed(1)), study_effort_hours: 6.0, urgency: 'RECOMMENDED' },
        { chapter: 'Current Electricity', marks_to_gain: Number(((100 - (currentMastery['Current Electricity'] || 70)) * 0.12).toFixed(1)), study_effort_hours: 4.0, urgency: 'RECOMMENDED' }
      ]
    });
  };

  const updateMastery = (chapter: string, val: number) => {
    const updated = { ...mastery, [chapter]: val };
    setMastery(updated);
    recalculatePrediction(exam, updated);
  };

  // Launch targeted remedial drill for weak chapter
  const launchRemedialDrill = (chapter: string) => {
    setActiveDrillChapter(chapter);
    setDrillIndex(0);
    setDrillSelected(null);
    setDrillScore(0);
    setDrillFinished(false);

    // Mock real high-yield drill questions for the chapter
    setDrillQuestions([
      {
        id: 'dq1',
        question: `In ${chapter}, if the parameter is doubled under constant conditions, the physical response will:`,
        options: ['Double linearly', 'Increase by factor of 4 (square law)', 'Remain unchanged', 'Reduce to half'],
        correct_index: 1
      },
      {
        id: 'dq2',
        question: `Which fundamental conservation law governs the equilibrium equations in ${chapter}?`,
        options: ['Conservation of Energy', 'Conservation of Momentum', 'Conservation of Charge', 'All of the above'],
        correct_index: 0
      },
      {
        id: 'dq3',
        question: `Calculate the fractional change in ${chapter} when an error of 1% is introduced into the prime variable:`,
        options: ['1%', '2%', '0.5%', '4%'],
        correct_index: 1
      }
    ]);
  };

  const handleAnswerDrill = (optIdx: number) => {
    if (drillSelected !== null) return;
    setDrillSelected(optIdx);

    const isCorrect = (optIdx === drillQuestions[drillIndex].correct_index);
    if (isCorrect) setDrillScore((s) => s + 1);

    setTimeout(() => {
      if (drillIndex + 1 < drillQuestions.length) {
        setDrillIndex((i) => i + 1);
        setDrillSelected(null);
      } else {
        setDrillFinished(true);
        // Boost chapter mastery by +15% upon drill completion!
        if (activeDrillChapter) {
          const currentVal = mastery[activeDrillChapter] || 60;
          const boostedVal = Math.min(100, currentVal + 15);
          const updated = { ...mastery, [activeDrillChapter]: boostedVal };
          setMastery(updated);
          recalculatePrediction(exam, updated);
        }
      }
    }, 1200);
  };

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Header Banner */}
      <div
        className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <div>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center gap-2">
            🎯 NEET &amp; JEE Main Physics Score Predictor
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">
            Bayesian Mastery Probability × 10-Year Question Weightage × FSRS Memory Retention
          </p>
        </div>

        {/* Exam Toggle Buttons */}
        <div className="flex items-center gap-1 bg-white/50 p-1.5 rounded-2xl">
          <button
            onClick={() => recalculatePrediction('NEET', mastery)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              exam === 'NEET' ? 'bg-white shadow text-[var(--dp-color-ink)]' : 'text-stone-700'
            }`}
          >
            NEET Physics (180 Marks)
          </button>
          <button
            onClick={() => recalculatePrediction('JEE_MAIN', mastery)}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${
              exam === 'JEE_MAIN' ? 'bg-white shadow text-[var(--dp-color-ink)]' : 'text-stone-700'
            }`}
          >
            JEE Main (100 Marks)
          </button>
        </div>
      </div>

      {/* Top 3 Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="p-5 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.09)] shadow-sm text-center">
          <span className="text-xs text-[var(--dp-color-ink-secondary)] font-semibold block">Predicted Score</span>
          <span className="text-3xl font-black text-[var(--dp-color-ink)] font-mono">
            {prediction.predicted_score} <span className="text-xs text-stone-400">/ {prediction.total_marks}</span>
          </span>
          <span className="text-[11px] block mt-1 text-emerald-700 font-bold">
            {prediction.readiness_index}% Exam Syllabus Ready
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.09)] shadow-sm text-center">
          <span className="text-xs text-[var(--dp-color-ink-secondary)] font-semibold block">Estimated National Percentile</span>
          <span className="text-3xl font-black text-[var(--dp-color-ink)] font-mono">
            {prediction.predicted_percentile}%
          </span>
          <span className="text-[11px] block mt-1 text-[var(--dp-color-ink-secondary)]">
            Based on competitive rank curves
          </span>
        </div>

        <div className="p-5 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.09)] shadow-sm text-center">
          <span className="text-xs text-[var(--dp-color-ink-secondary)] font-semibold block">Immediate Marks Opportunity</span>
          <span className="text-3xl font-black text-amber-600 font-mono">
            +{(prediction.total_marks - prediction.predicted_score).toFixed(1)}
          </span>
          <span className="text-[11px] block mt-1 text-amber-800 font-semibold">
            Reclaimable through targeted revision
          </span>
        </div>
      </div>

      {/* Interactive Chapter Mastery Sliders */}
      <div className="p-6 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.09)] shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-[var(--dp-color-ink)]">
          📊 Adjust Your Chapter Mastery Inputs (Live Dynamic Forecast)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 pt-1">
          {Object.entries(mastery).map(([ch, val]) => (
            <div key={ch} className="p-3.5 rounded-2xl bg-white border border-stone-200 shadow-sm space-y-2">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-stone-800">{ch}</span>
                <span className="text-pink-600 font-mono">{val}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                value={val}
                onChange={(e) => updateMastery(ch, Number(e.target.value))}
                className="w-full accent-pink-600 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </div>

      {/* High Yield ROI Recommendations with Remedial Revision Drills */}
      <div className="p-6 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.09)] shadow-sm space-y-4">
        <h2 className="text-sm font-bold text-[var(--dp-color-ink)] flex justify-between items-center">
          <span>⚡ High Yield Study Actions (Maximum Marks Return on Time)</span>
          <span className="text-xs font-normal text-stone-500">Click drill to immediately reclaim marks</span>
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {prediction.high_yield_recommendations.map((item, idx: number) => (
            <div key={idx} className="p-4 rounded-xl bg-[var(--dp-color-surface-cool)] border border-[rgba(56,49,57,0.1)] space-y-3 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-center">
                  <span className="font-bold text-xs text-[var(--dp-color-ink)]">{item.chapter}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)]">
                    {item.urgency}
                  </span>
                </div>
                <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1.5">
                  Potential Gain: <strong className="text-green-700">+{item.marks_to_gain} marks</strong>
                </p>
                <p className="text-[10px] text-[var(--dp-color-ink-secondary)]">
                  Estimated Revision: {item.study_effort_hours}h
                </p>
              </div>

              <button
                onClick={() => launchRemedialDrill(item.chapter)}
                className="w-full py-2 px-3 text-xs font-bold rounded-xl bg-pink-600 text-white hover:bg-pink-700 transition shadow-sm text-center"
              >
                Launch Revision Drill 🚀
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Targeted Remedial Drill Modal */}
      {activeDrillChapter && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-xl w-full shadow-2xl border space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <div>
                <h3 className="text-base font-black text-stone-800">
                  ⚡ Targeted Remedial Drill: {activeDrillChapter}
                </h3>
                <span className="text-xs text-stone-500">
                  Question {drillIndex + 1} of {drillQuestions.length} · Boosts predicted score upon completion
                </span>
              </div>
              <button
                onClick={() => setActiveDrillChapter(null)}
                className="w-8 h-8 rounded-full bg-stone-100 font-bold hover:bg-stone-200"
              >
                ✕
              </button>
            </div>

            {!drillFinished ? (
              <div className="space-y-4">
                <p className="text-sm font-bold text-stone-900 leading-relaxed">
                  {drillQuestions[drillIndex]?.question}
                </p>

                <div className="space-y-2">
                  {drillQuestions[drillIndex]?.options.map((opt, oIdx) => {
                    const isSelected = (drillSelected === oIdx);
                    const isCorrect = (oIdx === drillQuestions[drillIndex].correct_index);
                    let btnColor = 'bg-stone-50 border-stone-200 text-stone-800 hover:bg-stone-100';
                    if (drillSelected !== null) {
                      if (isCorrect) btnColor = 'bg-emerald-100 border-emerald-500 text-emerald-900 font-bold';
                      else if (isSelected) btnColor = 'bg-red-100 border-red-500 text-red-900';
                    }

                    return (
                      <button
                        key={oIdx}
                        disabled={drillSelected !== null}
                        onClick={() => handleAnswerDrill(oIdx)}
                        className={`w-full p-3 rounded-xl border text-xs text-left transition flex items-center justify-between ${btnColor}`}
                      >
                        <span><strong className="mr-2">{String.fromCharCode(65 + oIdx)}.</strong> {opt}</span>
                        {drillSelected !== null && isCorrect && <span>✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-3xl mx-auto">
                  🎉
                </div>
                <h4 className="text-lg font-black text-stone-800">Drill Completed!</h4>
                <p className="text-xs text-stone-600 max-w-sm mx-auto">
                  Score: <strong>{drillScore}/{drillQuestions.length}</strong>. Your mastery in <strong>{activeDrillChapter}</strong> has been boosted by <strong className="text-pink-600">+15%</strong>, lifting your predicted score and national percentile!
                </p>
                <button
                  onClick={() => setActiveDrillChapter(null)}
                  className="px-6 py-2.5 rounded-xl bg-stone-900 text-white font-bold text-xs"
                >
                  View Updated Prediction
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
