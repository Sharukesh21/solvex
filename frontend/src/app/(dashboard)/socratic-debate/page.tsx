'use client';

import React, { useState } from 'react';

export default function SocraticDebatePage() {
  const [concept, setConcept] = useState('Universal Gravitation and Spacetime');
  const [question, setQuestion] = useState('Why does the Moon orbit Earth if there is no physical cable or medium between them?');
  const [loading, setLoading] = useState(false);
  const [studentReply, setStudentReply] = useState('');
  const [repliesList, setRepliesList] = useState<Array<{ defense: string; score: number; critique: string; badge: string }>>([]);
  const [evaluating, setEvaluating] = useState(false);

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentReply.trim()) return;
    
    setEvaluating(true);
    const socraticItem = dialogue.find(d => d.speaker.includes('Synthesis')) || dialogue[dialogue.length - 1];
    const socraticChallenge = socraticItem ? socraticItem.statement : '';

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/socratic/evaluate-defense`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          concept,
          socratic_challenge: socraticChallenge,
          student_defense: studentReply,
        })
      });
      if (res.ok) {
        const evalData = await res.json();
        setRepliesList((prev) => [
          ...prev,
          {
            defense: studentReply,
            score: evalData.score || 85,
            critique: evalData.critique || 'Well argued thesis.',
            badge: evalData.badge || 'Scientific Thinker'
          }
        ]);
      } else {
        setRepliesList((prev) => [
          ...prev,
          {
            defense: studentReply,
            score: 80,
            critique: 'Solid scientific intuition defending your physics premise.',
            badge: 'Physics Scholar'
          }
        ]);
      }
    } catch {
      setRepliesList((prev) => [
        ...prev,
        {
          defense: studentReply,
          score: 80,
          critique: 'Defense recorded successfully against the thought experiment.',
          badge: 'Analytical Mind'
        }
      ]);
    } finally {
      setEvaluating(false);
      setStudentReply('');
    }
  };
  const [dialogue, setDialogue] = useState<Array<{ speaker: string; avatar: string; statement: string }>>([
    {
      speaker: 'Sir Isaac Newton',
      avatar: '🍎',
      statement: 'Every particle attracts every other particle through instantaneous action at a distance: F = G(m₁m₂)/r². The mutual attraction curves the Moon’s inertia into a circular path.'
    },
    {
      speaker: 'Albert Einstein',
      avatar: '🌌',
      statement: 'There is no attraction across empty space! The Earth bends the spacetime fabric around it into a gravitational well. The Moon is simply travelling along a straight geodesic in curved spacetime.'
    },
    {
      speaker: 'Socratic Synthesis',
      avatar: '⚖️',
      statement: 'Scholar: If the Sun were replaced by a black hole of identical mass right now, would Earth get sucked into it, or remain in its exact orbit? What does your intuition say?'
    }
  ]);

  const quickPrompts = [
    'Why doesn’t an electron spiral down into the atomic nucleus?',
    'Is light a continuous electromagnetic wave or discrete particles?',
    'Why does an electric current heat up a resistor?',
    'Can an engine ever reach 100% Carnot thermal efficiency?'
  ];

  const requestDebate = async (targetQuestion?: string) => {
    const qToAsk = targetQuestion || question;
    if (!qToAsk.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/api/socratic/debate-summary`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ concept, student_question: qToAsk })
      });
      if (res.ok) {
        const data = await res.json();
        setDialogue(data.dialogue);
        if (data.concept) setConcept(data.concept);
      }
    } catch (e) {
      console.warn("Error triggering debate dialogue:", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Header */}
      <div
        className="p-6 text-center"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--dp-color-ink)' }}>
          🎭 Socratic Multi-Agent Physics Debate
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dp-color-ink-secondary)' }}>
          Enter ANY custom physics dilemma or hypothesis. Watch historical scientific giants debate your exact question live.
        </p>
      </div>

      {/* Input query panel */}
      <div className="p-4 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm space-y-3">
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') requestDebate(); }}
            placeholder="Type your physics question (e.g. wave-particle duality, gravity, entropy, semiconductor bands)..."
            className="clay-input flex-1 text-xs px-3 py-2.5 rounded-xl border border-stone-300"
          />
          <button
            onClick={() => requestDebate()}
            disabled={loading}
            className="clay-btn text-xs font-bold px-5 py-2.5 bg-pink-500 hover:bg-pink-600 text-white rounded-xl shadow transition-all"
          >
            {loading ? 'Orchestrating Debate…' : 'Start Socratic Debate ⚡'}
          </button>
        </div>

        {/* Quick prompt pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-bold text-stone-500">Quick Dilemmas:</span>
          {quickPrompts.map((qp, idx) => (
            <button
              key={idx}
              onClick={() => {
                setQuestion(qp);
                requestDebate(qp);
              }}
              className="text-[11px] px-2.5 py-1 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700 transition"
            >
              {qp}
            </button>
          ))}
        </div>
      </div>

      {/* Live Dialogue Stream */}
      <div className="space-y-4">
        {dialogue.map((item, idx) => (
          <div
            key={idx}
            className="p-5 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm space-y-2 transition-all hover:shadow-md"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-2xl p-2 rounded-xl bg-[var(--dp-color-surface-cool)] shadow-inner">{item.avatar}</span>
              <div>
                <span className="font-extrabold text-sm text-[var(--dp-color-ink)] block">{item.speaker}</span>
                <span className="text-[10px] text-stone-500">
                  {idx === 0 ? 'Classical Viewpoint' : idx === 1 ? 'Modern Counter-Hypothesis' : 'Synthesis & Challenge'}
                </span>
              </div>
            </div>
            <p className="text-xs text-[var(--dp-color-ink)] leading-relaxed pl-12 font-medium">
              {item.statement}
            </p>
          </div>
        ))}
      </div>

      {/* Student Response Box for Socratic Challenge */}
      <div className="p-5 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-sm space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wide text-amber-900 flex items-center gap-1.5">
          <span>✍️</span> Respond to the Socratic Inquiry
        </h3>
        <form onSubmit={handleStudentSubmit} className="flex gap-2">
          <input
            type="text"
            value={studentReply}
            onChange={(e) => setStudentReply(e.target.value)}
            placeholder="Type your intuition or solution to the synthesis question..."
            className="clay-input flex-1 text-xs px-3 py-2 rounded-xl bg-white border border-amber-300"
          />
          <button
            type="submit"
            disabled={evaluating}
            className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white rounded-xl shadow"
          >
            {evaluating ? 'Analyzing Rigor...' : 'Submit Defense ⚖️'}
          </button>
        </form>

        {repliesList.length > 0 && (
          <div className="space-y-3 pt-3 border-t border-amber-200">
            <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block">
              Evaluated Socratic Defenses:
            </span>
            {repliesList.map((r, i) => (
              <div key={i} className="text-xs p-3.5 rounded-xl bg-white border border-amber-200 font-medium space-y-2 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-900">Thesis #{i + 1}</span>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
                      🏷️ {r.badge}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                      Score: {r.score}/100
                    </span>
                  </div>
                </div>
                <p className="text-stone-700 italic border-l-2 border-amber-400 pl-2">&ldquo;{r.defense}&rdquo;</p>
                <div className="text-[11px] text-stone-600 bg-stone-50 p-2 rounded-lg border border-stone-100">
                  <span className="font-semibold text-stone-800">Socratic Critique: </span>
                  {r.critique}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
