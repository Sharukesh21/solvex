'use client';

import { useState } from 'react';
import { api } from '@/api/client';
import { useAuthStore } from '@/store/authStore';

interface CustomFormula {
  id?: string;
  title: string;
  latex?: string;
  formula?: string;
  variables?: string;
  desc?: string;
  chapter?: string;
  isCustom?: boolean;
  numericalQuestion?: string;
  steps?: string[];
  answer?: string;
}

interface ExamQuestionRaw {
  q_no?: number;
  question: string;
  options?: string[];
  option_a?: string;
  option_b?: string;
  correct_index?: number;
}

interface ExamPaperData {
  db_exam_id?: string;
  title?: string;
  part_1_mcqs?: ExamQuestionRaw[];
  part_2_short?: ExamQuestionRaw[];
  part_3_brief?: ExamQuestionRaw[];
  part_4_long?: ExamQuestionRaw[];
  exam_title?: string;
  total_marks?: number;
  duration_minutes?: number;
}

interface ExamQuestionItem {
  id: string;
  choiceKey?: string;
  part: string;
  partTitle: string;
  qNo: number;
  type: 'mcq' | 'short' | 'brief' | 'long';
  question?: string;
  options?: string[];
  option_a?: string;
  option_b?: string;
  correct_index?: number;
  marks: number;
}

interface EvalQuestionResult {
  status?: string;
  marks_awarded?: number;
  max_marks?: number;
  q_no?: number | string;
  feedback?: string;
  correct_answer?: string;
  student_answer?: string;
  examiner_remark?: string;
}

interface EvalResultData {
  total_marks_awarded?: number;
  total_max_marks?: number;
  marks_obtained?: number;
  total_marks?: number;
  percentage?: number;
  grade?: string;
  overall_feedback?: string;
  feedback_summary?: string;
  question_evaluations?: EvalQuestionResult[];
}

interface VisionResultData {
  recognized_problem?: string;
  transcribed_question?: string;
  detected_concept?: string;
  formula_applied?: string;
  solution?: string;
  steps?: string[];
  step_by_step_solution?: string[];
  final_answer?: string;
  status?: string;
  error?: string;
}

export default function PracticePage() {
  const { user } = useAuthStore();
  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';

  const [activeTab, setActiveTab] = useState<'exam_sim' | 'formulas' | 'handwritten'>('exam_sim');
  const [selectedClass, setSelectedClass] = useState<number>(10);

  // Custom Formula addition state for Teachers
  const [customFormulas, setCustomFormulas] = useState<CustomFormula[]>([]);
  const [newFormulaTitle, setNewFormulaTitle] = useState('');
  const [newFormulaLatex, setNewFormulaLatex] = useState('');
  const [newFormulaDesc, setNewFormulaDesc] = useState('');
  const [newFormulaChapter, setNewFormulaChapter] = useState('Current Electricity');
  const [savingFormula, setSavingFormula] = useState(false);
  const [formulaNotice, setFormulaNotice] = useState<string | null>(null);

  // Exam simulator state
  const [examRunning, setExamRunning] = useState(false);
  const [loadingExam, setLoadingExam] = useState(false);
  const [examPaper, setExamPaper] = useState<ExamPaperData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalResultData | null>(null);
  const [currentStep, setCurrentStep] = useState<number>(0);

  // Handwritten Vision state
  const [imageFile, setImageFile] = useState<string | null>(null);
  const [visionSolving, setVisionSolving] = useState(false);
  const [visionResult, setVisionResult] = useState<VisionResultData | null>(null);

  const handleGenerateExam = async () => {
    setLoadingExam(true);
    setEvalResult(null);
    setAnswers({});
    setCurrentStep(0);
    try {
      const data = await api.post<{ paper: ExamPaperData; exam_id: string }>('/exams/generate', {
        student_class: selectedClass,
        duration_minutes: 180,
        pattern: 'TN_BOARD_FULL',
      });
      setExamPaper({ ...data.paper, db_exam_id: data.exam_id });
      setExamRunning(true);
    } catch {
      alert('Could not generate exam paper. Please check backend status.');
    } finally {
      setLoadingExam(false);
    }
  };

  const handleSubmitExam = async () => {
    if (!examPaper?.db_exam_id) return;
    setSubmitting(true);
    try {
      const res = await api.post<{ evaluation_report: EvalResultData }>('/exams/submit', {
        exam_paper_id: examPaper.db_exam_id,
        answers: answers,
      });
      setEvalResult(res.evaluation_report);
      setExamRunning(false);
    } catch {
      alert('Submission evaluation error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => { setImageFile(reader.result as string); };
      reader.readAsDataURL(file);
    }
  };

  const handleSolveHandwritten = async () => {
    if (!imageFile) return;
    setVisionSolving(true);
    setVisionResult(null);
    try {
      const data = await api.post<VisionResultData>('/chat/handwritten-solve', {
        image_base64: imageFile,
        student_class: selectedClass,
        language: 'english',
      });
      setVisionResult(data);
    } catch {
      alert('Error parsing handwritten image. Ensure the image is clear.');
    } finally {
      setVisionSolving(false);
    }
  };

  /* ── inline style helpers ─────────────────────────────────────── */
  const clayCard = {
    background: 'var(--dp-color-surface)',
    borderRadius: 'var(--dp-radius-surface)',
    boxShadow:
      '0 8px 32px -4px rgba(56,49,57,0.14), inset 2px 2px 6px rgba(255,255,255,0.70), inset -2px -2px 6px rgba(56,49,57,0.10)',
    color: 'var(--dp-color-ink)',
    fontFamily: 'var(--dp-typography-face)',
  } as React.CSSProperties;

  return (
    <div
      className="flex-1 p-6 md:p-8 space-y-6 max-w-6xl mx-auto"
      style={{ fontFamily: 'var(--dp-typography-face)', color: 'var(--dp-color-ink)' }}
    >
      {/* Header — pink accent tray */}
      <div
        className="p-6 md:p-8 flex flex-wrap items-center justify-between gap-4"
        style={{
          borderRadius: 'var(--dp-radius-tray)',
          background: 'var(--dp-color-accent)',
          boxShadow:
            '0 12px 48px -8px rgba(56,49,57,0.18), inset 3px 3px 10px rgba(255,255,255,0.72), inset -3px -3px 10px rgba(56,49,57,0.12)',
        }}
      >
        <div>
          <div
            className="inline-flex items-center gap-2 px-3 py-1 mb-2 text-xs font-semibold tracking-wider uppercase"
            style={{
              borderRadius: 'var(--dp-radius-control)',
              background: 'var(--dp-color-surface)',
              color: 'var(--dp-color-ink)',
            }}
          >
            Examination &amp; Advanced Solver Engine
          </div>
          <h1
            className="text-2xl md:text-3xl font-black tracking-tight"
            style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}
          >
            Smart Exam Simulator &amp; Problem Vision
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}>
            Official Tamil Nadu Board Blueprint Exam Simulator &amp; Handwritten Problem Vision Solver.
          </p>
        </div>

        {/* Class selector pills */}
        <div
          className="flex items-center gap-1.5 p-1.5 flex-wrap"
          style={{
            borderRadius: '24px',
            background: 'var(--dp-color-surface)',
            boxShadow: 'inset 2px 2px 5px rgba(56,49,57,0.10), inset -1px -1px 3px rgba(255,255,255,0.65)',
          }}
        >
          {[6, 7, 8, 9, 10, 11, 12].map((c) => (
            <button
              key={c}
              onClick={() => setSelectedClass(c)}
              aria-pressed={selectedClass === c}
              className="px-3 py-1.5 text-xs font-bold transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
              style={{
                borderRadius: '18px',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--dp-typography-face)',
                background: selectedClass === c ? 'var(--dp-color-accent)' : 'transparent',
                color: 'var(--dp-color-ink)',
                boxShadow: selectedClass === c
                  ? '0 3px 10px -3px rgba(56,49,57,0.18), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)'
                  : 'none',
              }}
            >
              Class {c}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-3 pb-3 flex-wrap"
        style={{ borderBottom: '1px solid rgba(56,49,57,0.10)' }}
        role="tablist"
      >
        {[
          { id: 'formulas', label: '∑ Question-by-Question Formula & Numerical Bank' },
          { id: 'exam_sim', label: '📝 Board Exam Simulator (70M)' },
          { id: 'handwritten', label: '📷 Handwritten Problem Solver' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            role="tab"
            aria-selected={activeTab === tab.id}
            className="px-4 py-2 text-sm font-semibold transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
            style={{
              borderRadius: '20px',
              border: 'none',
              cursor: 'pointer',
              fontFamily: 'var(--dp-typography-face)',
              background: activeTab === tab.id ? 'var(--dp-color-surface-compare)' : 'transparent',
              color: 'var(--dp-color-ink)',
              boxShadow: activeTab === tab.id
                ? '0 4px 14px -4px rgba(56,49,57,0.14), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)'
                : 'none',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB: QUESTION-BY-QUESTION FORMULA & NUMERICAL BANK */}
      {activeTab === 'formulas' && (
        <div className="space-y-6">
          <div className="p-6 space-y-3" style={clayCard}>
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                  ∑ Structured Formula &amp; Step-by-Step Numerical Bank
                </h2>
                <p className="text-xs" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                  Master physics derivations, variable definitions, and solve targeted numericals question-by-question for Class {selectedClass}.
                </p>
              </div>
            </div>
          </div>

          {/* Teacher-Only: Add Custom Formula */}
          {isTeacher && (
            <div className="p-6 rounded-3xl bg-amber-50/70 border border-amber-200/80 space-y-4 shadow-sm">
              <div className="flex justify-between items-center">
                <span className="text-xs font-black uppercase tracking-wider text-amber-900">
                  ✍️ Faculty Custom Formula Curator (Class {selectedClass})
                </span>
                {formulaNotice && (
                  <span className="text-xs font-bold text-green-700">{formulaNotice}</span>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Formula Name (e.g., Ampère's Circuital Law)"
                  value={newFormulaTitle}
                  onChange={(e) => setNewFormulaTitle(e.target.value)}
                  className="clay-input text-xs font-semibold p-2.5 bg-white"
                />
                <input
                  type="text"
                  placeholder="LaTeX expression (e.g., \oint \vec{B} \cdot d\vec{l} = \mu_0 I)"
                  value={newFormulaLatex}
                  onChange={(e) => setNewFormulaLatex(e.target.value)}
                  className="clay-input text-xs font-mono p-2.5 bg-white"
                />
              </div>
              <textarea
                rows={2}
                placeholder="Variable definitions, derivation notes, or curriculum hints..."
                value={newFormulaDesc}
                onChange={(e) => setNewFormulaDesc(e.target.value)}
                className="clay-input w-full text-xs font-semibold p-2.5 bg-white"
              />
              <button
                type="button"
                disabled={savingFormula || !newFormulaTitle.trim()}
                onClick={async () => {
                  if (!newFormulaTitle.trim()) return;
                  setSavingFormula(true);
                  try {
                    await api.post('/teacher/formulas/add', {
                      chapter: newFormulaChapter,
                      formula_name: newFormulaTitle,
                      latex: newFormulaLatex || newFormulaTitle,
                      description: newFormulaDesc || 'Custom curriculum addition by faculty.',
                      student_class: selectedClass,
                    });
                    setCustomFormulas([
                      {
                        id: `cust_${Date.now()}`,
                        title: newFormulaTitle,
                        formula: newFormulaLatex || newFormulaTitle,
                        variables: newFormulaDesc || 'Custom curriculum addition by faculty.',
                        numericalQuestion: `Apply ${newFormulaTitle} to calculate the unknown parameter in standard SI units.`,
                        steps: ['Step 1: Identify given quantities from problem statement.', 'Step 2: Substitute into formula.'],
                        answer: 'Solved'
                      },
                      ...customFormulas,
                    ]);
                    setFormulaNotice(`Formula "${newFormulaTitle}" added to Bank!`);
                    setNewFormulaTitle('');
                    setNewFormulaLatex('');
                    setNewFormulaDesc('');
                    setTimeout(() => setFormulaNotice(null), 3500);
                  } catch {
                    alert('Error adding custom formula.');
                  } finally {
                    setSavingFormula(false);
                  }
                }}
                className="clay-btn px-4 py-2 text-xs font-bold bg-amber-500 text-stone-900 shadow-sm disabled:opacity-50"
              >
                {savingFormula ? 'Saving...' : '+ Save Custom Formula to Bank'}
              </button>
            </div>
          )}

          {/* Custom Formulas Rendered First */}
          {customFormulas.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {customFormulas.map((item) => (
                <div key={item.id} className="p-5 rounded-2xl bg-amber-50 border border-amber-300 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-black text-amber-900">{item.title}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-800">FACULTY CURATED</span>
                  </div>
                  <div className="font-mono text-sm font-black p-2.5 bg-white rounded-xl text-stone-900 border">
                    {item.formula}
                  </div>
                  <p className="text-xs text-stone-600">{item.variables}</p>
                </div>
              ))}
            </div>
          )}

          {/* Class-Specific Formula Bank Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              {
                id: 'q1',
                title: "Coulomb's Law in Electrostatics",
                formula: 'F = (1 / 4πε₀) · (|q₁ · q₂| / r²)',
                variables: 'q₁, q₂: charges in Coulombs; r: distance in metres; ε₀: permittivity of free space (8.854 × 10⁻¹² C² N⁻¹ m⁻²)',
                numericalQuestion: 'Two point charges of +2 μC and -4 μC are placed 0.5 m apart in vacuum. Calculate the electrostatic force between them.',
                steps: [
                  'Step 1: Identify given quantities: q₁ = 2 × 10⁻⁶ C, q₂ = -4 × 10⁻⁶ C, r = 0.5 m',
                  'Step 2: Apply Coulomb constant k = 1 / (4πε₀) = 9 × 10⁹ N m² C⁻²',
                  'Step 3: F = (9 × 10⁹ × 2 × 10⁻⁶ × 4 × 10⁻⁶) / (0.5)² = 0.072 / 0.25 = 0.288 N (Attractive)'
                ],
                answer: '0.288 N (Attractive)'
              },
              {
                id: 'q2',
                title: "Ohm's Law & Drift Velocity",
                formula: 'I = n · A · e · v_d  and  V = I · R',
                variables: 'n: charge carrier density; A: cross-section area; e: elementary charge (1.6 × 10⁻¹⁹ C); v_d: drift velocity',
                numericalQuestion: 'A copper wire of cross-sectional area 1.0 × 10⁻⁶ m² carries a steady current of 2.0 A. If carrier density n = 8.5 × 10²⁸ m⁻³, calculate the drift velocity of electrons.',
                steps: [
                  'Step 1: Given: A = 1.0 × 10⁻⁶ m², I = 2.0 A, n = 8.5 × 10²⁸ m⁻³, e = 1.6 × 10⁻¹⁹ C',
                  'Step 2: Rearrange formula: v_d = I / (n · A · e)',
                  'Step 3: v_d = 2.0 / (8.5 × 10²⁸ × 1.0 × 10⁻⁶ × 1.6 × 10⁻¹⁹) = 2.0 / 13600 = 1.47 × 10⁻⁴ m/s'
                ],
                answer: '1.47 × 10⁻⁴ m/s'
              },
              {
                id: 'q3',
                title: 'Capacitance of a Parallel Plate Capacitor',
                formula: 'C = (ε₀ · ε_r · A) / d',
                variables: 'A: plate area; d: plate separation; ε₀: permittivity of free space; ε_r: dielectric constant',
                numericalQuestion: 'A parallel plate capacitor has plate area 20 cm² and plate separation 1 mm with air as dielectric. Calculate its capacitance.',
                steps: [
                  'Step 1: Convert units: A = 20 × 10⁻⁴ m², d = 1 × 10⁻³ m, ε_r = 1 (air)',
                  'Step 2: C = (8.854 × 10⁻¹² × 20 × 10⁻⁴) / (1 × 10⁻³)',
                  'Step 3: C = 1.77 × 10⁻¹⁴ / 10⁻³ = 1.77 × 10⁻¹¹ F = 17.7 pF'
                ],
                answer: '17.7 pF'
              },
              {
                id: 'q4',
                title: "Einstein's Photoelectric Equation",
                formula: 'hν = Φ₀ + K_max = hν₀ + (1/2) m v_max²',
                variables: 'h: Planck constant (6.626 × 10⁻³⁴ J s); ν: photon frequency; Φ₀: work function; K_max: max kinetic energy',
                numericalQuestion: 'Light of wavelength 400 nm falls on a metal surface with work function 2.2 eV. Find the maximum kinetic energy of ejected photoelectrons.',
                steps: [
                  'Step 1: Incident photon energy E = hc / λ = (1240 eV·nm) / 400 nm = 3.10 eV',
                  'Step 2: Work function Φ₀ = 2.20 eV',
                  'Step 3: K_max = E - Φ₀ = 3.10 eV - 2.20 eV = 0.90 eV'
                ],
                answer: '0.90 eV'
              }
            ].map((card) => (
              <div key={card.id} className="p-5 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm space-y-3">
                <div className="flex justify-between items-start">
                  <h3 className="font-extrabold text-sm text-[var(--dp-color-ink)]">{card.title}</h3>
                  <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-pink-100 text-pink-800">
                    Question &amp; Formula
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-stone-900 text-amber-300 font-mono text-xs shadow-inner">
                  {card.formula}
                </div>

                <p className="text-[11px] text-stone-500 italic">
                  <strong>Variables:</strong> {card.variables}
                </p>

                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs space-y-2">
                  <strong className="text-amber-950 block">📌 Problem:</strong>
                  <p className="text-stone-800">{card.numericalQuestion}</p>

                  <details className="mt-2 text-stone-700 cursor-pointer">
                    <summary className="text-[11px] font-bold text-amber-900 hover:underline">
                      Show Step-by-Step Derivation &amp; Solution
                    </summary>
                    <div className="mt-2 space-y-1 pl-2 border-l-2 border-amber-400">
                      {card.steps.map((st, i) => (
                        <div key={i} className="text-[11px] font-mono text-stone-700">{st}</div>
                      ))}
                      <div className="pt-1 font-bold text-emerald-800 text-xs">
                        Target Answer: {card.answer}
                      </div>
                    </div>
                  </details>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 1: BOARD EXAM SIMULATOR */}
      {activeTab === 'exam_sim' && (
        <div className="space-y-6">
          {!examRunning && !evalResult && (
            <div className="p-8 text-center space-y-4" style={clayCard}>
              <h2 className="text-xl font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                Tamil Nadu Board Class {selectedClass} Physics Mock Examination
              </h2>
              <p className="text-sm max-w-xl mx-auto" style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}>
                Generates full blueprint papers (Part I: 15 MCQs, Part II: 2M Short, Part III: 3M Numericals, Part IV: 5M Derivations). Evaluated by automated AI Rubric.
              </p>
              <button
                onClick={handleGenerateExam}
                disabled={loadingExam}
                className="clay-btn"
                style={{ padding: '0.75em 2em', fontSize: 'var(--dp-typography-small)' }}
              >
                {loadingExam ? 'Generating Official Blueprint Paper…' : '⚡ Generate & Start Exam'}
              </button>
            </div>
          )}

          {examRunning && examPaper && (
            <div className="space-y-6">
              {(() => {
                const allQuestions: ExamQuestionItem[] = [];
                if (examPaper.part_1_mcqs) {
                  examPaper.part_1_mcqs.forEach((q: ExamQuestionRaw, i: number) => {
                    allQuestions.push({
                      id: `mcq_${i}`,
                      part: 'PART I',
                      partTitle: 'Multiple Choice Question (1 Mark)',
                      qNo: q.q_no || i + 1,
                      type: 'mcq',
                      question: q.question,
                      options: q.options || [],
                      marks: 1,
                    });
                  });
                }
                if (examPaper.part_2_short) {
                  examPaper.part_2_short.forEach((q: ExamQuestionRaw, i: number) => {
                    allQuestions.push({
                      id: `short_${i}`,
                      part: 'PART II',
                      partTitle: 'Short Answer Question (2 Marks)',
                      qNo: q.q_no || i + 16,
                      type: 'short',
                      question: q.question,
                      marks: 2,
                    });
                  });
                }
                if (examPaper.part_3_brief) {
                  examPaper.part_3_brief.forEach((q: ExamQuestionRaw, i: number) => {
                    allQuestions.push({
                      id: `brief_${i}`,
                      part: 'PART III',
                      partTitle: 'Brief Explanation & Derivation (3 Marks)',
                      qNo: q.q_no || i + 25,
                      type: 'brief',
                      question: q.question,
                      marks: 3,
                    });
                  });
                }
                if (examPaper.part_4_long) {
                  examPaper.part_4_long.forEach((q: ExamQuestionRaw, i: number) => {
                    allQuestions.push({
                      id: `long_${i}`,
                      choiceKey: `long_choice_${i}`,
                      part: 'PART IV',
                      partTitle: 'Comprehensive Derivation / Essay (5 Marks)',
                      qNo: q.q_no || i + 34,
                      type: 'long',
                      option_a: q.option_a,
                      option_b: q.option_b,
                      marks: 5,
                    });
                  });
                }

                const totalQ = allQuestions.length || 1;
                const safeStep = Math.min(Math.max(0, currentStep), totalQ - 1);
                const activeQ = allQuestions[safeStep] || allQuestions[0];
                const answeredCount = Object.keys(answers).length;
                const progressPct = Math.round(((safeStep + 1) / totalQ) * 100);

                return (
                  <div className="space-y-6">
                    {/* Stepper Status Bar */}
                    <div
                      className="p-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl"
                      style={{
                        background: 'var(--dp-color-surface-compare)',
                        boxShadow: 'inset 2px 2px 5px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.09)',
                      }}
                    >
                      <div>
                        <span className="text-xs uppercase font-bold text-stone-500 block">Exam Simulator Mode</span>
                        <span className="font-black text-sm text-[var(--dp-color-ink)]">{examPaper.title}</span>
                      </div>

                      <div className="flex items-center gap-4">
                        <span className="text-xs font-bold font-mono px-3 py-1 rounded-xl bg-white shadow-sm text-stone-800">
                          Answered: {answeredCount} / {totalQ}
                        </span>
                        <span
                          className="text-xs font-black px-3 py-1.5 rounded-xl bg-[var(--dp-color-ink)] text-[var(--dp-color-surface)] shadow"
                        >
                          Total: {examPaper.total_marks} Marks
                        </span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-bold text-stone-600">
                        <span>Question {safeStep + 1} of {totalQ} ({activeQ.part})</span>
                        <span>{progressPct}% Completed</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-stone-200 overflow-hidden">
                        <div
                          className="h-full bg-pink-500 transition-all duration-300 rounded-full"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Question Jump Palette */}
                    <div className="p-3.5 rounded-2xl bg-white border border-stone-200 shadow-sm">
                      <span className="text-[10px] font-bold text-stone-400 uppercase tracking-wider block mb-2">
                        Question-by-Question Jump Palette:
                      </span>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                        {allQuestions.map((q, idx) => {
                          const isAnswered = answers[q.id] && answers[q.id].trim().length > 0;
                          const isCurrent = safeStep === idx;
                          return (
                            <button
                              key={idx}
                              onClick={() => setCurrentStep(idx)}
                              className={`w-7 h-7 text-[11px] font-bold rounded-lg transition-all flex items-center justify-center ${
                                isCurrent
                                  ? 'bg-pink-600 text-white ring-2 ring-pink-400 scale-105'
                                  : isAnswered
                                  ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                              }`}
                            >
                              {idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* ACTIVE QUESTION DISPLAY */}
                    <div className="p-8 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-md space-y-6">
                      <div className="flex justify-between items-center pb-3 border-b border-stone-100">
                        <span className="text-xs font-black uppercase text-pink-700 tracking-wider">
                          {activeQ.part} · {activeQ.partTitle}
                        </span>
                        <span className="text-xs px-2.5 py-1 rounded-xl bg-amber-100 text-amber-900 font-bold">
                          {activeQ.marks} {activeQ.marks === 1 ? 'Mark' : 'Marks'}
                        </span>
                      </div>

                      {activeQ.type === 'mcq' && (
                        <div className="space-y-4">
                          <h3 className="text-base font-bold text-[var(--dp-color-ink)] leading-relaxed">
                            {activeQ.qNo}. {activeQ.question}
                          </h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            {(activeQ.options ?? []).map((opt: string, optIdx: number) => {
                              const isSelected = answers[activeQ.id] === opt;
                              // After eval: colour by correctness, not just selection
                              const isCorrectOpt = evalResult && optIdx === activeQ.correct_index;
                              const isWrongPick = evalResult && isSelected && !isCorrectOpt;

                              let borderCls = 'border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800';
                              if (evalResult) {
                                if (isCorrectOpt) borderCls = 'border-green-500 bg-green-50 text-green-900 ring-2 ring-green-400';
                                else if (isWrongPick) borderCls = 'border-red-400 bg-red-50 text-red-900 ring-2 ring-red-300';
                              } else if (isSelected) {
                                borderCls = 'bg-pink-100 border-pink-500 text-pink-950 ring-2 ring-pink-400 shadow-sm';
                              }

                              return (
                                <label
                                  key={optIdx}
                                  onClick={() => !evalResult && setAnswers({ ...answers, [activeQ.id]: opt })}
                                  className={`flex items-center gap-3 p-4 text-xs font-semibold rounded-2xl cursor-pointer border transition-all ${borderCls}`}
                                >
                                  <input
                                    type="radio"
                                    name={activeQ.id}
                                    value={opt}
                                    checked={isSelected}
                                    readOnly={!!evalResult}
                                    onChange={() => !evalResult && setAnswers({ ...answers, [activeQ.id]: opt })}
                                  />
                                  <span>
                                    <strong className="mr-2">{String.fromCharCode(65 + optIdx)}.</strong> {opt}
                                    {evalResult && isCorrectOpt && <span className="ml-2 text-green-700 font-bold">✓ Correct</span>}
                                    {evalResult && isWrongPick && <span className="ml-2 text-red-600 font-bold">✗ Your Answer</span>}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {activeQ.type === 'short' && (
                        <div className="space-y-4">
                          <h3 className="text-base font-bold text-[var(--dp-color-ink)] leading-relaxed">
                            {activeQ.qNo}. {activeQ.question}
                          </h3>
                          <textarea
                            rows={4}
                            placeholder="Type your concise short answer with units..."
                            value={answers[activeQ.id] || ''}
                            onChange={(e) => setAnswers({ ...answers, [activeQ.id]: e.target.value })}
                            className="w-full clay-input p-3 text-xs leading-relaxed"
                          />
                        </div>
                      )}

                      {activeQ.type === 'brief' && (
                        <div className="space-y-4">
                          <h3 className="text-base font-bold text-[var(--dp-color-ink)] leading-relaxed">
                            {activeQ.qNo}. {activeQ.question}
                          </h3>
                          <textarea
                            rows={5}
                            placeholder="Write complete derivation steps, formula substitutions and SI units..."
                            value={answers[activeQ.id] || ''}
                            onChange={(e) => setAnswers({ ...answers, [activeQ.id]: e.target.value })}
                            className="w-full clay-input p-3 text-xs leading-relaxed font-mono"
                          />
                        </div>
                      )}

                      {activeQ.type === 'long' && (
                        <div className="space-y-4">
                          <span className="font-bold text-sm text-[var(--dp-color-ink)] block">
                            Question {activeQ.qNo} — Choose Option (a) or (b):
                          </span>
                          <div className="space-y-2 p-4 rounded-2xl bg-stone-100 border border-stone-200">
                            <p className="text-xs font-semibold text-stone-900"><strong>Option (a):</strong> {activeQ.option_a}</p>
                            <p className="text-xs font-semibold text-stone-500 italic text-center">— OR —</p>
                            <p className="text-xs font-semibold text-stone-900"><strong>Option (b):</strong> {activeQ.option_b}</p>
                          </div>

                          <div className="flex gap-4 text-xs font-bold pt-1">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name={activeQ.choiceKey}
                                value="a"
                                checked={answers[activeQ.choiceKey ?? ''] !== 'b'}
                                onChange={() => setAnswers({ ...answers, [activeQ.choiceKey ?? '']: 'a' })}
                              />
                              Answering Option (a)
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name={activeQ.choiceKey}
                                value="b"
                                checked={answers[activeQ.choiceKey ?? ''] === 'b'}
                                onChange={() => setAnswers({ ...answers, [activeQ.choiceKey ?? '']: 'b' })}
                              />
                              Answering Option (b)
                            </label>
                          </div>

                          <textarea
                            rows={6}
                            placeholder="Write comprehensive derivation, step-by-step physical reasoning, diagrams referenced..."
                            value={answers[activeQ.id] || ''}
                            onChange={(e) => setAnswers({ ...answers, [activeQ.id]: e.target.value })}
                            className="w-full clay-input p-3 text-xs leading-relaxed font-mono"
                          />
                        </div>
                      )}

                      {/* Stepper Controls: Prev / Next / Submit */}
                      <div className="flex justify-between items-center pt-6 border-t border-stone-100">
                        <button
                          type="button"
                          disabled={safeStep === 0}
                          onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
                          className="px-5 py-2.5 text-xs font-bold rounded-xl bg-stone-100 text-stone-800 disabled:opacity-40 hover:bg-stone-200 transition"
                        >
                          ← Previous Question
                        </button>

                        {safeStep < totalQ - 1 ? (
                          <button
                            type="button"
                            onClick={() => setCurrentStep((prev) => Math.min(totalQ - 1, prev + 1))}
                            className="px-6 py-2.5 text-xs font-bold rounded-xl bg-pink-500 text-white shadow hover:bg-pink-600 transition"
                          >
                            Next Question →
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={handleSubmitExam}
                            disabled={submitting}
                            className="px-7 py-2.5 text-xs font-black rounded-xl bg-green-600 hover:bg-green-700 text-white shadow-lg transition"
                          >
                            {submitting ? 'Submitting & Evaluating...' : '✓ Finish & Submit Exam'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {evalResult && (
            <div className="p-8 space-y-6" style={{ ...clayCard, background: 'var(--dp-color-surface-support)' }}>
              <div
                className="flex justify-between items-center pb-4"
                style={{ borderBottom: '1px solid rgba(56,49,57,0.10)' }}
              >
                <div>
                  <h2 className="text-2xl font-black" style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}>
                    🏆 Examination Evaluation Report
                  </h2>
                  <p className="text-xs mt-1" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                    Tamil Nadu State Board Rubric Assessment
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-black" style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.04em' }}>
                    {evalResult.marks_obtained} / {evalResult.total_marks || 70}
                  </span>
                  <span className="block text-xs font-bold" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                    Grade: {evalResult.grade || 'A'} ({evalResult.percentage || 85}%)
                  </span>
                </div>
              </div>
              <div
                className="p-4 space-y-2"
                style={{ borderRadius: '20px', background: 'var(--dp-color-surface)', boxShadow: 'inset 2px 2px 5px rgba(56,49,57,0.09), inset -1px -1px 3px rgba(255,255,255,0.60)' }}
              >
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                  Examiner Feedback
                </span>
                <p className="text-sm" style={{ color: 'var(--dp-color-ink)', lineHeight: 'var(--dp-typography-reading-leading)' }}>
                  {evalResult.feedback_summary}
                </p>
              </div>

              {/* Question-by-Question Detailed Assessment Table */}
              {evalResult.question_evaluations && evalResult.question_evaluations.length > 0 && (
                <div className="space-y-3 pt-2">
                  <h3 className="text-sm font-black uppercase tracking-wider text-[var(--dp-color-ink)]">
                    📋 Question-by-Question Evaluation Breakdown:
                  </h3>
                  <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                    {evalResult.question_evaluations.map((qe: EvalQuestionResult, idx: number) => {
                      const isCorrect = qe.status === 'CORRECT' || qe.marks_awarded === qe.max_marks;
                      return (
                        <div
                          key={idx}
                          className="p-3.5 rounded-2xl border flex items-start justify-between gap-3 text-xs"
                          style={{
                            background: isCorrect ? 'rgba(34, 197, 94, 0.08)' : 'rgba(239, 68, 68, 0.08)',
                            borderColor: isCorrect ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)',
                          }}
                        >
                          <div className="space-y-1">
                            <span className="font-black text-stone-800">
                              Question {qe.q_no}
                            </span>
                            <p className="text-stone-700">
                              <strong>Your Answer:</strong> {qe.student_answer || 'Unattempted'}
                            </p>
                            {qe.examiner_remark && (
                              <p className="text-stone-600 italic">
                                💡 {qe.examiner_remark}
                              </p>
                            )}
                          </div>
                          <span
                            className="font-mono font-bold px-2.5 py-1 rounded-xl text-xs flex-shrink-0"
                            style={{
                              background: isCorrect ? '#22c55e' : '#ef4444',
                              color: '#fff',
                            }}
                          >
                            {qe.marks_awarded} / {qe.max_marks} Marks
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              <button
                onClick={() => setEvalResult(null)}
                className="clay-btn clay-btn-surface"
                style={{ padding: '0.5em 1.5em', fontSize: 'var(--dp-typography-small)' }}
              >
                ← Back to Practice Hub
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: HANDWRITTEN PROBLEM SOLVER */}
      {activeTab === 'handwritten' && (
        <div className="space-y-6">
          <div className="p-6 space-y-4" style={clayCard}>
            <h2 className="text-lg font-bold" style={{ color: 'var(--dp-color-ink)' }}>
              📷 Multimodal Handwritten Equation &amp; Diagram Solver
            </h2>
            <p className="text-xs" style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}>
              Upload a clear photo of your handwritten physics equations, circuit diagrams, or numerical working.
            </p>
            <div className="flex items-center gap-4 pt-2 flex-wrap">
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                aria-label="Upload handwritten problem image"
                className="text-xs cursor-pointer"
                style={{ color: 'var(--dp-color-ink-secondary)' }}
              />
              <button
                onClick={handleSolveHandwritten}
                disabled={!imageFile || visionSolving}
                className="clay-btn"
                style={{ padding: '0.5em 1.5em', fontSize: 'var(--dp-typography-small)' }}
              >
                {visionSolving ? 'Extracting Variables & Solving…' : '⚡ Solve with AI Vision'}
              </button>
            </div>
            {imageFile && (
              <div
                className="mt-4 p-2 inline-block"
                style={{ borderRadius: '20px', background: 'var(--dp-color-ground)', boxShadow: 'inset 2px 2px 5px rgba(56,49,57,0.09)' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageFile} alt="Uploaded Problem" className="max-h-64 rounded-xl object-contain" />
              </div>
            )}
          </div>

          {visionResult && (
            <div className="p-6 space-y-4" style={{ ...clayCard, background: 'var(--dp-color-surface-compare)' }}>
              <h3 className="text-md font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                📐 Verified Solution &amp; Derivation
              </h3>
              <div
                className="p-4 space-y-2 text-sm"
                style={{ borderRadius: '20px', background: 'var(--dp-color-surface)', boxShadow: 'inset 2px 2px 5px rgba(56,49,57,0.09), inset -1px -1px 3px rgba(255,255,255,0.60)' }}
              >
                <p style={{ color: 'var(--dp-color-ink)' }}><strong>Question Transcribed:</strong> {visionResult.transcribed_question}</p>
                <p style={{ color: 'var(--dp-color-ink)' }}><strong>Concept Detected:</strong> <span style={{ color: 'var(--dp-color-ink-secondary)' }}>{visionResult.detected_concept}</span></p>
                <p style={{ color: 'var(--dp-color-ink)' }}><strong>Formula Applied:</strong> <code style={{ background: 'var(--dp-color-ground)', padding: '0.1em 0.4em', borderRadius: '6px' }}>{visionResult.formula_applied}</code></p>
                <p style={{ color: 'var(--dp-color-ink)' }}><strong>Final Answer:</strong> <span className="font-bold">{visionResult.final_answer}</span></p>
              </div>
              {visionResult.step_by_step_solution && (
                <div className="space-y-1 pt-2">
                  <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                    Step-by-Step Derivation:
                  </span>
                  {visionResult.step_by_step_solution.map((step: string, idx: number) => (
                    <div
                      key={idx}
                      className="p-2.5 text-xs font-mono"
                      style={{ borderRadius: '12px', background: 'var(--dp-color-surface)', color: 'var(--dp-color-ink)', boxShadow: 'inset 1px 1px 3px rgba(56,49,57,0.08)' }}
                    >
                      {step}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
