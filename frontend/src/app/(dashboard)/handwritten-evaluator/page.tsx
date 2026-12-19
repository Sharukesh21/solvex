'use client';

import React, { useState } from 'react';
import { Camera, Upload, CheckCircle2, AlertCircle, FileText, ArrowRight, Sparkles, Plus, Trash2 } from 'lucide-react';
import { api } from '@/api/client';

interface HandwrittenEvalResult {
  marks_awarded?: number;
  max_marks?: number;
  total_score_awarded?: number;
  max_score?: number;
  percentage?: number;
  detected_concept?: string;
  rubric_breakdown?: Record<string, { awarded: number; max: number }>;
  feedback?: string;
  extracted_text?: string;
  step_by_step_feedback?: string[];
  step_by_step_solution?: string[];
  final_answer?: string;
  suggestions?: string[];
}

export default function HandwrittenSolverPage() {
  const [images, setImages] = useState<string[]>([]);
  const [evaluating, setEvaluating] = useState(false);
  const [result, setResult] = useState<HandwrittenEvalResult | null>(null);
  const [compressing, setCompressing] = useState(false);

  // Client-side HTML5 Canvas Image Downsampler (Prevents HTTP 413 & supports multi-page derivations)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setCompressing(true);
    const newPages: string[] = [];
    let processed = 0;

    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1200;
          const MAX_HEIGHT = 1600;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            const compressed = canvas.toDataURL('image/jpeg', 0.82);
            newPages.push(compressed);
          }
          processed++;
          if (processed === files.length) {
            setImages((prev) => [...prev, ...newPages]);
            setCompressing(false);
          }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  };

  const removePage = (idx: number) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEvaluate = async () => {
    if (images.length === 0) return;
    try {
      setEvaluating(true);
      const res = await api.post<HandwrittenEvalResult>('/chat/handwritten-solve', {
        images_base64: images,
        student_class: 12,
        language: 'english'
      });
      setResult(res);
    } catch (err: unknown) {
      console.error(err);
      alert('Error: ' + (err instanceof Error ? err.message : 'Could not evaluate handwritten submission'));
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-[var(--dp-color-surface-compare)] text-[var(--dp-color-ink)]">
          Vision AI Multimodal Evaluator
        </span>
        <h1 className="text-2xl font-black text-[var(--dp-color-ink)] mt-2 flex items-center gap-2">
          Handwritten Answer & Derivation Evaluator
        </h1>
        <p className="text-xs text-[var(--dp-color-ink-secondary)]">
          Photograph single or multi-page handwritten physics derivations, free-body diagrams, or numerical working for AI rubric grading.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Upload Pane — Clay Cushion */}
        <div className="clay-cushion clay-shadow space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[var(--dp-color-ink)]/10">
            <div className="flex items-center gap-2">
              <Camera className="w-4 h-4 text-[var(--dp-color-ink)]" />
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--dp-color-ink)]">
                Upload Answer Pages ({images.length})
              </h2>
            </div>
            {images.length > 0 && (
              <button
                onClick={() => setImages([])}
                className="text-[11px] text-red-500 font-bold hover:underline"
              >
                Clear all
              </button>
            )}
          </div>

          <label className="border-2 border-dashed border-[var(--dp-color-accent)]/40 rounded-3xl p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-[var(--dp-color-ground)]/40 transition text-center">
            <div className="w-12 h-12 rounded-full bg-[var(--dp-color-surface-warm)] flex items-center justify-center text-xl mb-2 clay-shadow-sm">
              📸
            </div>
            <span className="text-xs font-bold text-[var(--dp-color-ink)]">
              {compressing ? 'Optimizing pages...' : 'Click or drag pages here (Multi-page supported)'}
            </span>
            <span className="text-[10px] text-[var(--dp-color-ink-secondary)] mt-0.5">
              Upload Page 1, Page 2, Page 3 derivations simultaneously
            </span>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>

          {images.length > 0 && (
            <div className="grid grid-cols-3 gap-2 max-h-48 overflow-y-auto p-1">
              {images.map((page, idx) => (
                <div key={idx} className="relative rounded-xl overflow-hidden border border-[var(--dp-color-ink)]/10 bg-black/10 group h-24">
                  <img src={page} alt={`Page ${idx + 1}`} className="object-cover w-full h-full" />
                  <span className="absolute bottom-1 left-1 bg-black/70 text-[9px] text-white px-1.5 py-0.5 rounded font-mono">
                    P{idx + 1}
                  </span>
                  <button
                    onClick={() => removePage(idx)}
                    className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full opacity-80 hover:opacity-100"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={handleEvaluate}
            disabled={images.length === 0 || evaluating || compressing}
            className="clay-btn w-full py-2.5 text-xs flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {evaluating ? `Evaluating ${images.length} Page(s)...` : `Grade My Submission (${images.length} ${images.length === 1 ? 'Page' : 'Pages'})`}
          </button>
        </div>

        {/* Evaluation Output — Clay Cushion */}
        <div className="clay-cushion clay-shadow flex flex-col justify-between">
          <div className="flex items-center gap-2 pb-2 border-b border-[var(--dp-color-ink)]/10 mb-4">
            <FileText className="w-4 h-4 text-[var(--dp-color-ink)]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[var(--dp-color-ink)]">Pedagogical Evaluation</h2>
          </div>

          {result ? (
            <div className="space-y-3 flex-1 overflow-y-auto max-h-[460px] pr-1">
              {result.total_score_awarded !== undefined && (
                <div className="p-3 rounded-2xl bg-[var(--dp-color-surface-cool)] text-xs text-[var(--dp-color-ink)] font-black flex justify-between items-center clay-shadow-sm">
                  <span>Score Awarded:</span>
                  <span className="text-base text-[var(--dp-color-accent)] font-extrabold">
                    {result.total_score_awarded} / {result.max_score || 5.0} Marks
                  </span>
                </div>
              )}

              {result.detected_concept && (
                <div className="p-3 rounded-2xl bg-[var(--dp-color-surface-warm)] text-xs text-[var(--dp-color-ink)] font-bold clay-shadow-sm">
                  Concept: {result.detected_concept}
                </div>
              )}

              {result.rubric_breakdown && (
                <div className="p-3 rounded-2xl bg-[var(--dp-color-ground)] space-y-2 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--dp-color-ink-secondary)]">State Board 4-Tier Rubric:</span>
                  {Object.entries(result.rubric_breakdown).map(([tier, data]) => (
                    <div key={tier} className="flex justify-between items-center border-b border-black/5 pb-1">
                      <span className="capitalize text-[11px] font-medium text-[var(--dp-color-ink)]">
                        {tier.replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-[11px] font-bold text-[var(--dp-color-accent)]">
                        {data.awarded} / {data.max} M
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {result.step_by_step_solution && (
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--dp-color-ink-secondary)]">Step-by-Step Breakdown:</span>
                  {result.step_by_step_solution.map((step: string, idx: number) => (
                    <div key={idx} className="p-2.5 rounded-xl bg-[var(--dp-color-ground)] text-xs text-[var(--dp-color-ink)] leading-relaxed">
                      {step}
                    </div>
                  ))}
                </div>
              )}

              {result.final_answer && (
                <div className="p-3 rounded-2xl bg-[var(--dp-color-surface-support)] text-xs text-[var(--dp-color-ink)] font-black clay-shadow-sm">
                  Final Answer: {result.final_answer}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-2">
              <div className="w-14 h-14 rounded-full bg-[var(--dp-color-surface-cool)] flex items-center justify-center text-2xl clay-shadow-sm">
                📝
              </div>
              <p className="text-xs font-bold text-[var(--dp-color-ink)]">No evaluation pending</p>
              <p className="text-[11px] text-[var(--dp-color-ink-secondary)] max-w-xs">
                Upload your handwritten physics answer (single or multi-page) to receive step-by-step marks, missing steps, and SI unit verification.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
