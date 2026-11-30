'use client';

import React, { useState, useRef } from 'react';

interface LabRecordingToolbarProps {
  canvasRef?: React.RefObject<HTMLCanvasElement | null>;
  labTitle: string;
}

export function LabRecordingToolbar({ canvasRef, labTitle }: LabRecordingToolbarProps) {
  const [recording, setRecording] = useState(false);
  const [recordedVideoUrl, setRecordedVideoUrl] = useState<string | null>(null);
  const [annotation, setAnnotation] = useState('');
  const [savedNotes, setSavedNotes] = useState<string[]>([]);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = () => {
    // Locate the WebGL Canvas rendered by Three.js
    const canvas = canvasRef?.current || document.querySelector('canvas');
    if (!canvas) {
      alert('Simulation canvas not found.');
      return;
    }

    try {
      const stream = (canvas as HTMLCanvasElement).captureStream(30);
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setRecordedVideoUrl(url);
      };

      recorder.start();
      setRecording(true);
    } catch (e: unknown) {
      alert('Screen/Canvas recording is not supported on this device/browser.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  };

  const addAnnotation = () => {
    if (!annotation.trim()) return;
    setSavedNotes((prev) => [...prev, `${new Date().toLocaleTimeString()}: ${annotation.trim()}`]);
    setAnnotation('');
  };

  return (
    <div
      className="p-3 mb-3 rounded-2xl flex flex-wrap items-center justify-between gap-3"
      style={{
        background: 'var(--dp-color-surface)',
        border: '1px solid rgba(56,49,57,0.1)',
        fontFamily: 'var(--dp-typography-face)',
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-xs font-bold text-[var(--dp-color-ink)]">
          🎥 3D Lab Recorder:
        </span>
        {!recording ? (
          <button
            onClick={startRecording}
            className="px-3 py-1 rounded-xl text-xs font-bold bg-[var(--dp-color-accent)] text-[var(--dp-color-ink)] hover:opacity-90"
          >
            Record Experiment Run
          </button>
        ) : (
          <button
            onClick={stopRecording}
            className="px-3 py-1 rounded-xl text-xs font-bold bg-red-400 text-white animate-pulse"
          >
            ⏹ Stop Recording
          </button>
        )}

        {recordedVideoUrl && (
          <a
            href={recordedVideoUrl}
            download={`${labTitle.toLowerCase().replace(/\s+/g, '_')}_experiment.webm`}
            className="px-3 py-1 rounded-xl text-xs font-bold bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)]"
          >
            ⬇️ Download Recording (.webm)
          </a>
        )}
      </div>

      <div className="flex items-center gap-2 flex-1 max-w-md">
        <input
          type="text"
          value={annotation}
          onChange={(e) => setAnnotation(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addAnnotation()}
          placeholder="Add annotated observation (e.g. at 2.5m, oscillation aligns)..."
          className="clay-input text-xs flex-1"
          style={{ padding: '0.4em 0.8em' }}
        />
        <button
          onClick={addAnnotation}
          disabled={!annotation.trim()}
          className="clay-btn text-xs"
          style={{ padding: '0.4em 0.8em' }}
        >
          Pin Note 📌
        </button>
      </div>

      {savedNotes.length > 0 && (
        <div className="w-full pt-2 border-t border-[rgba(56,49,57,0.08)] flex flex-wrap gap-2 text-[11px]">
          <span className="font-bold text-[var(--dp-color-ink-secondary)]">Pinned Annotations:</span>
          {savedNotes.map((n, i) => (
            <span key={i} className="px-2 py-0.5 rounded-lg bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)]">
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
