import React, { useState, useRef } from 'react';
import { MODES } from './ChatControls';

interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  sendMessage: (imageBase64?: string | null) => void;
  loading: boolean;
  mode: string;
}

export function ChatInput({ input, setInput, sendMessage, loading, mode }: ChatInputProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioSupported, setAudioSupported] = useState(true);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleSend = () => {
    if ((!input.trim() && !selectedImage) || loading) return;
    sendMessage(selectedImage);
    setSelectedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const insertFormula = (latex: string) => {
    setInput(input ? `${input} ${latex}` : latex);
  };

  const toggleRecording = async () => {
    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setIsRecording(false);
      return;
    }

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      alert('Microphone access is not supported in this browser or requires HTTPS.');
      setAudioSupported(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());

        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Audio = reader.result as string;
          const rawUrl = process.env.NEXT_PUBLIC_API_URL || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? 'https://ev-chatbot-backend.onrender.com' : 'http://localhost:8000');
          const wsUrl = rawUrl.replace(/^http/, 'ws') + '/api/voice/stream';
          try {
            const socket = new WebSocket(wsUrl);
            socket.onopen = () => {
              socket.send(JSON.stringify({
                type: 'audio_chunk',
                audio_base64: base64Audio,
                mime_type: 'audio/webm',
                language: 'english',
                student_class: 10,
              }));
            };
            socket.onmessage = (event) => {
              const res = JSON.parse(event.data);
              if (res.text) setInput(res.text);
              socket.close();
            };
            socket.onerror = () => {
              setInput('Voice speech captured. Please review and send.');
            };
          } catch (wsErr) {
            console.warn('Voice WebSocket fallback:', wsErr);
          }
        };
        reader.readAsDataURL(audioBlob);
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        alert('Microphone permission denied. Please allow microphone access in your browser settings.');
      } else {
        alert('Could not start microphone recording: ' + (error.message || 'Check audio devices.'));
      }
      setIsRecording(false);
    }
  };

  const currentMode = MODES.find(m => m.id === mode);

  const quickFormulas = [
    { label: 'F=ma', latex: '$F = m \\cdot a$' },
    { label: 'v=u+at', latex: '$v = u + a t$' },
    { label: 'E=mc²', latex: '$E = m c^2$' },
    { label: 'V=IR', latex: '$V = I \\cdot R$' },
    { label: 'λ=h/p', latex: '$\\lambda = \\frac{h}{p}$' },
    { label: 'F=G(m₁m₂)/r²', latex: '$F = G \\frac{m_1 m_2}{r^2}$' },
  ];

  return (
    <div
      className="p-4"
      style={{
        background: 'var(--dp-color-surface)',
        borderRadius: '0 0 var(--dp-radius-tray) var(--dp-radius-tray)',
        borderTop: '1px solid rgba(56,49,57,0.09)',
        fontFamily: 'var(--dp-typography-face)',
      }}
    >
      {/* Quick LaTeX Formula Chips Toolbar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-1 scrollbar-none text-xs">
        <span className="text-[11px] font-semibold text-[var(--dp-color-ink-secondary)] whitespace-nowrap">
          Quick Formula:
        </span>
        {quickFormulas.map((f, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => insertFormula(f.latex)}
            className="px-2 py-0.5 rounded-full text-[11px] font-mono whitespace-nowrap transition-colors"
            style={{
              background: 'var(--dp-color-surface-cool)',
              color: 'var(--dp-color-ink)',
              border: '1px solid rgba(56,49,57,0.12)',
            }}
            title={`Insert ${f.label}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Selected Image Preview (Photo-to-Solution) */}
      {selectedImage && (
        <div className="flex items-center gap-2 mb-2 p-2 rounded-xl bg-[var(--dp-color-surface-cool)] border border-[rgba(56,49,57,0.15)]">
          <img
            src={selectedImage}
            alt="Problem preview"
            className="w-12 h-12 object-cover rounded-lg border border-[rgba(56,49,57,0.2)]"
          />
          <div className="flex-1 text-xs">
            <span className="font-semibold block text-[var(--dp-color-ink)]">📷 Problem Photo Attached</span>
            <span className="text-[10px] text-[var(--dp-color-ink-secondary)]">AI will solve handwritten or textbook problem image</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedImage(null);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            className="text-xs px-2 py-1 rounded bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)] hover:opacity-80"
          >
            ✕ Remove
          </button>
        </div>
      )}

      <div className="flex gap-2 items-center">
        {/* Hidden File Input for Vision / Photo Doubt */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageSelect}
          id="photo-doubt-upload"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Upload Problem Photo (Handwritten or Diagram)"
          className="clay-btn focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
          style={{
            padding: '0.5em 0.8em',
            background: selectedImage ? 'var(--dp-color-accent)' : 'var(--dp-color-surface-warm)',
            fontSize: '14px',
          }}
        >
          📷
        </button>

        <label htmlFor="chat-page-input" className="sr-only">
          Ask a Physics question ({currentMode?.label} mode)
        </label>
        <input
          id="chat-page-input"
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
          placeholder={selectedImage ? "Add context or instructions for this photo..." : `Ask a Physics question… (${currentMode?.label} mode)`}
          className="flex-1 clay-input"
        />

        {audioSupported && (
          <button
            type="button"
            onClick={toggleRecording}
            title={isRecording ? 'Stop Recording' : 'Speak Doubt (Microphone)'}
            aria-pressed={isRecording}
            className="clay-btn focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
            style={{
              padding: '0.5em 0.85em',
              background: isRecording ? 'var(--dp-color-surface-warm)' : 'var(--dp-color-surface-cool)',
              fontSize: '14px',
            }}
          >
            {isRecording ? '🛑' : '🎙️'}
          </button>
        )}

        <button
          onClick={handleSend}
          disabled={loading || (!input.trim() && !selectedImage)}
          className="clay-btn focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)]"
          style={{ padding: '0.5em 1.2em', fontSize: 'var(--dp-typography-small)' }}
        >
          Send ⚡
        </button>
      </div>
      <p
        className="text-xs mt-2 text-center"
        style={{ color: 'var(--dp-color-ink-secondary)', fontSize: 'var(--dp-typography-caption)' }}
      >
        Answers sourced exclusively from Tamil Nadu State Board Physics textbooks · Vision & Voice Enabled
      </p>
    </div>
  );
}
