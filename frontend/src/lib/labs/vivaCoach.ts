import { useState, useCallback, useRef } from 'react';
import { VivaQuestion } from '@/components/labs/VivaVoceModal';

interface PreviousAnswer {
  question: string;
  correct: boolean;
}

/**
 * useVivaCoach — adaptive AI viva question generator.
 * Calls /api/viva-coach with the student's current parameter state and recorded results.
 * Difficulty auto-escalates based on running correct answer ratio.
 */
export function useVivaCoach(labTitle: string, governingEquations: string[]) {
  const [questions, setQuestions] = useState<VivaQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const previousAnswersRef = useRef<PreviousAnswer[]>([]);

  const computeDifficulty = (answers: PreviousAnswer[]): number => {
    if (answers.length === 0) return 1;
    const correctRatio = answers.filter((a) => a.correct).length / answers.length;
    if (correctRatio >= 0.8) return Math.min(5, Math.floor(answers.length / 2) + 3);
    if (correctRatio >= 0.5) return 2;
    return 1;
  };

  const generateNext = useCallback(
    async (
      currentParams: Record<string, number | string>,
      sessionResults: Record<string, number | string>
    ) => {
      setLoading(true);
      setError(null);
      try {
        const difficulty = computeDifficulty(previousAnswersRef.current);
        const res = await fetch('/api/viva-coach', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            labTitle,
            governingEquations,
            currentParams,
            sessionResults,
            previousAnswers: previousAnswersRef.current,
            difficultyLevel: difficulty,
          }),
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error ?? `HTTP ${res.status}`);
        }

        const question: VivaQuestion = await res.json();
        setQuestions((prev) => [...prev, question]);
        return question;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        return null;
      } finally {
        setLoading(false);
      }
    },
    [labTitle, governingEquations]
  );

  const recordAnswer = useCallback((question: string, correct: boolean) => {
    previousAnswersRef.current = [...previousAnswersRef.current, { question, correct }];
  }, []);

  const reset = useCallback(() => {
    setQuestions([]);
    setError(null);
    previousAnswersRef.current = [];
  }, []);

  return { questions, loading, error, generateNext, recordAnswer, reset };
}
