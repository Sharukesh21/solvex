import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: 'GEMINI_API_KEY not set' }, { status: 500 });
  }

  const body = await req.json();
  const {
    labTitle,
    governingEquations,
    currentParams,
    sessionResults,
    previousAnswers = [],
    difficultyLevel = 1,
  } = body;

  const previousQnA = (previousAnswers as Array<{ question: string; correct: boolean }>)
    .map((qa, i) => `Q${i + 1}: ${qa.question} → ${qa.correct ? 'CORRECT' : 'WRONG'}`)
    .join('\n');

  const systemPrompt = `You are a strict but encouraging physics lab examiner for Indian school students.

The student just completed the virtual lab: "${labTitle}".
Governing equations used: ${Array.isArray(governingEquations) ? governingEquations.join('; ') : ''}

Current experimental parameters set by student:
${Object.entries(currentParams as Record<string, unknown>)
  .map(([k, v]) => `  - ${k}: ${v}`)
  .join('\n')}

Recorded results from their session:
${Object.entries(sessionResults as Record<string, unknown>)
  .map(([k, v]) => `  - ${k}: ${v}`)
  .join('\n')}

Previous questions and answers:
${previousQnA || '(No previous questions)'}

Difficulty level: ${difficultyLevel}/5

INSTRUCTIONS:
1. Generate exactly ONE multiple-choice question with 4 options.
2. The question MUST reference the specific numbers the student set (not generic).
3. At difficulty 1-2: test direct formula application.
4. At difficulty 3-4: test conceptual understanding (what happens if X changes).
5. At difficulty 5: test error analysis, uncertainty, or real-world application.
6. The correct answer must be unambiguously derivable from the given equations.
7. Explanation must cite the governing equation and show the calculation.

Respond ONLY with valid JSON in this exact shape:
{
  "question": "...",
  "options": ["option A", "option B", "option C", "option D"],
  "correctIndex": 0,
  "explanation": "..."
}`;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: systemPrompt }] }],
          generationConfig: {
            temperature: 0.65,
            maxOutputTokens: 600,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      return NextResponse.json({ error: `Gemini API error: ${errText}` }, { status: 502 });
    }

    const data = await res.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';

    // Safely parse JSON
    let question;
    try {
      question = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: 'Failed to parse AI response', raw: rawText }, { status: 500 });
    }

    return NextResponse.json(question);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
