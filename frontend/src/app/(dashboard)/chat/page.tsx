'use client';

import { useState, useRef, useEffect } from 'react';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { ChatControls } from '@/components/chat/ChatControls';
import { ChatInput } from '@/components/chat/ChatInput';
// katex CSS loaded globally via CDN link in layout.tsx — no local import needed

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `வணக்கம்! I'm **EV** — your Tamil Nadu State Board Physics tutor 🔬\n\nI can help you with Class 9–12 Physics:\n- 📖 **Learn** concepts from your textbook\n- 🧮 **Formulas** for any chapter\n- 🔢 **Numerical** problem solving\n- 📝 **Revision** summaries\n- ❓ **Quiz** practice\n- 🔬 **Lab** experiments\n\nSelect your class and mode below, then ask your question!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('learn');
  const [studentClass, setStudentClass] = useState<number | null>(null);
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [streamingAnswer, setStreamingAnswer] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingAnswer]);

  const sendMessage = async (imageBase64?: string | null) => {
    const textToSend = input.trim();
    if ((!textToSend && !imageBase64) || loading) return;

    // Display user message (show [Photo Attached] if user only sent image)
    const displayContent = textToSend || '📷 [Attached Physics Problem Photo]';
    const userMsg: Message = { role: 'user', content: displayContent };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setStreamingAnswer('');

    // Setup abort controller for streaming cancel if needed
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    const payload = {
      message: textToSend || 'Please analyze this physics diagram/problem and provide a step-by-step solution.',
      mode,
      student_class: studentClass,
      language,
      image_base64: imageBase64 || null,
    };

    try {
      // 1. Try Streaming SSE response for real-time ChatGPT feel
      let accumulated = '';
      let streamSucceeded = false;

      try {
        const stream = chatApi.streamChat(payload, abortController.signal);
        for await (const token of stream) {
          accumulated += token;
          setStreamingAnswer(accumulated);
          streamSucceeded = true;
        }
      } catch (streamErr) {
        console.warn('Stream failed or was unsupported, attempting non-streaming fallback:', streamErr);
      }

      if (streamSucceeded && accumulated.trim()) {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: accumulated,
        }]);
      } else {
        // Fallback to standard POST chat endpoint
        const data = await chatApi.sendMessage(payload);
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: data.answer,
          sources: data.sources,
        }]);
      }
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Could not connect to the AI engine. Please ensure the backend is running.',
      }]);
    } finally {
      setLoading(false);
      setStreamingAnswer('');
      abortControllerRef.current = null;
    }
  };

  return (
    <div
      className="flex flex-col h-[calc(100vh-0px)] max-w-4xl mx-auto w-full"
      style={{ fontFamily: 'var(--dp-typography-face)' }}
    >
      {/* Header — clay accent cushion */}
      <div
        className="p-5"
        style={{
          background: 'var(--dp-color-accent)',
          boxShadow:
            '0 4px 20px -4px rgba(56,49,57,0.16), inset 2px 2px 6px rgba(255,255,255,0.65), inset -2px -2px 6px rgba(56,49,57,0.12)',
        }}
      >
        <h1
          className="text-xl font-black tracking-tight"
          style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}
        >
          ⚡ EV Tutor
        </h1>
        <p
          className="text-sm mt-0.5"
          style={{ color: 'var(--dp-color-ink-secondary)', fontSize: 'var(--dp-typography-small)' }}
        >
          Tamil Nadu State Board Physics — Class 9 to 12
        </p>
      </div>

      <ChatControls
        studentClass={studentClass} setStudentClass={setStudentClass}
        language={language} setLanguage={setLanguage}
        mode={mode} setMode={setMode}
      />

      {/* Messages */}
      <div
        className="flex-1 overflow-y-auto p-5 space-y-4"
        style={{ background: 'var(--dp-color-ground)' }}
      >
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}

        {/* Live streaming message bubble */}
        {streamingAnswer && (
          <ChatMessage
            message={{
              role: 'assistant',
              content: streamingAnswer,
            }}
          />
        )}

        {loading && !streamingAnswer && (
          <div className="flex justify-start">
            <div
              className="w-8 h-8 flex items-center justify-center text-sm mr-2 font-bold flex-shrink-0"
              style={{
                borderRadius: '12px',
                background: 'var(--dp-color-accent)',
                color: 'var(--dp-color-ink)',
                boxShadow:
                  '0 4px 12px -3px rgba(56,49,57,0.18), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)',
              }}
              aria-hidden
            >
              ⚡
            </div>
            <div
              className="px-4 py-3"
              style={{
                borderRadius: '24px 24px 24px 6px',
                background: 'var(--dp-color-surface)',
                boxShadow:
                  '0 4px 16px -4px rgba(56,49,57,0.12), inset 2px 2px 5px rgba(255,255,255,0.68), inset -2px -2px 5px rgba(56,49,57,0.09)',
              }}
            >
              <div className="flex gap-1.5 items-center">
                <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--dp-color-accent)', animationDelay: '0ms' }} />
                <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--dp-color-surface-compare)', animationDelay: '150ms' }} />
                <span className="w-2 h-2 rounded-full animate-bounce" style={{ background: 'var(--dp-color-surface-cool)', animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <ChatInput
        input={input} setInput={setInput}
        sendMessage={sendMessage}
        loading={loading} mode={mode}
      />
    </div>
  );
}
