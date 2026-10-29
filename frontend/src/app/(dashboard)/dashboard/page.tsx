'use client';

import { useState, useRef, useEffect } from 'react';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import 'katex/dist/katex.min.css';

const QUICK_ACTIONS = [
  { label: 'Step-by-Step Derivation', icon: '📐', prompt: 'Derive the expression for the fringe width in Young’s double-slit experiment β = λD/d.' },
  { label: 'Numerical Solver', icon: '🔢', prompt: 'Two resistors of 6 ohm and 3 ohm are connected in parallel across 12V. Calculate current and power dissipated.' },
  { label: 'Conceptual Clarifier', icon: '💡', prompt: 'Explain Total Internal Reflection and its application in optical fibers simply.' },
  { label: 'Board Exam PYQ', icon: '📜', prompt: 'Show the most frequent 5-mark physics questions for Tamil Nadu State Board Class 12.' },
];

export default function LandingDashboardPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'learn' | 'socratic' | 'solver' | 'numerical' | 'formula'>('learn');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [speechLanguage, setSpeechLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const [isListening, setIsListening] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setAttachedImage(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = speechLanguage;
    recognition.continuous = false;
    recognition.interimResults = false;

    if (!isListening) {
      setIsListening(true);
      recognition.start();
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
    } else {
      setIsListening(false);
      recognition.stop();
    }
  };

  const handleSend = async (overridePrompt?: string) => {
    const text = overridePrompt || input.trim();
    if (!text && !attachedImage) return;

    const currentImg = attachedImage;
    setInput('');
    setAttachedImage(null);

    const userMsg: Message = {
      role: 'user',
      content: text,
      image: currentImg || undefined,
    };

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      abortControllerRef.current = new AbortController();
      let streamedResponse = '';

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: '' }
      ]);

      const stream = chatApi.streamChat(
        {
          message: text || 'Examine this attached physics diagram or handwritten formula.',
          mode: mode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        },
        abortControllerRef.current.signal
      );

      for await (const token of stream) {
        streamedResponse += token;
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            last.content = streamedResponse;
          }
          return updated;
        });
      }

      if (!streamedResponse) {
        const data = await chatApi.sendMessage({
          message: text || 'Examine this attached physics diagram or handwritten formula.',
          mode: mode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        });

        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            last.content = data.answer;
            last.sources = data.sources;
          }
          return updated;
        });
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      try {
        const data = await chatApi.sendMessage({
          message: text || 'Examine this attached physics diagram or handwritten formula.',
          mode: mode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        });
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            last.content = data.answer;
            last.sources = data.sources;
          }
          return updated;
        });
      } catch (fallbackErr) {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            last.content = '⚠️ Connection to the SOLVEX AI Engine is currently offline. Please ensure the backend server is running on port 8000.';
          }
          return updated;
        });
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-transparent">
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Top Header */}
      <header className="px-6 py-3.5 flex items-center justify-between border-b border-teal-500/10 bg-[#0B3037]/80 backdrop-blur-xl z-20 shadow-md">
        <div className="flex items-center gap-3">
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-400/30 font-semibold shadow-sm">
            SOLVEX 2.5
          </span>
          <span className="text-xs text-teal-100/70">Physics Tutor & Research Engine</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setMessages([])}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-teal-100 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-teal-400/20 transition"
          >
            ＋ New Session
          </button>

          <button
            onClick={() => setSpeechLanguage(speechLanguage === 'en-IN' ? 'ta-IN' : 'en-IN')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-teal-300 bg-teal-900/40 hover:bg-teal-900/60 border border-teal-400/30 transition shadow-sm"
          >
            {speechLanguage === 'ta-IN' ? '🌐 தமிழ்' : '🌐 English'}
          </button>
        </div>
      </header>

      {/* Main Workspace Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Center Chat View */}
        <div className="flex-1 flex flex-col justify-between items-center p-4 md:p-6 overflow-y-auto">
          {messages.length === 0 ? (
            /* Pristine Clean Hero Section */
            <div className="flex-1 flex flex-col items-center justify-center max-w-2xl w-full space-y-8 my-auto">
              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#134E5E] to-[#2DD4BF] p-[1.5px] shadow-xl shadow-teal-950/60 mb-2">
                  <div className="w-full h-full bg-[#0B3037] rounded-[14px] flex items-center justify-center text-2xl font-bold text-teal-300">
                    S
                  </div>
                </div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-sans">
                  What physics problem are we solving today?
                </h1>
                <p className="text-xs md:text-sm text-teal-100/75 max-w-md mx-auto">
                  Ask any numerical question, derive state board laws, or upload textbook diagrams for step-by-step reasoning.
                </p>
              </div>

              {/* Main Input Box */}
              <div className="w-full astra-glass rounded-2xl p-3 border border-teal-400/20 shadow-2xl focus-within:border-teal-400/50 transition-colors">
                <textarea
                  rows={3}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder="Ask SOLVEX a physics question, type a formula, or paste a problem..."
                  className="w-full bg-transparent text-white placeholder-teal-200/40 text-sm focus:outline-none resize-none px-2 font-sans"
                />

                {attachedImage && (
                  <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-teal-400/50 mb-2 ml-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachedImage} alt="Attachment" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setAttachedImage(null)}
                      className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/80 text-white text-[9px] flex items-center justify-center"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-teal-500/10 px-1">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-lg text-teal-200/70 hover:text-white hover:bg-white/[0.06] transition text-xs flex items-center gap-1.5"
                    title="Attach Diagram or Image"
                  >
                    <span>📎</span>
                    <span className="text-[11px]">Image</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {/* Mode Selector */}
                    <select
                      value={mode}
                      onChange={(e) => setMode(e.target.value as any)}
                      className="bg-[#0B3037] text-teal-300 text-[11px] font-mono rounded-lg px-2.5 py-1 border border-teal-500/30 outline-none cursor-pointer"
                    >
                      <option value="learn">Mode: Concept Tutor</option>
                      <option value="solver">Mode: Direct Solver</option>
                      <option value="socratic">Mode: Socratic Coach</option>
                      <option value="formula">Mode: Formula Matrix</option>
                    </select>

                    {/* Voice Mic */}
                    <button
                      onClick={toggleListening}
                      className={`p-1.5 rounded-lg text-xs transition ${
                        isListening
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 animate-pulse'
                          : 'text-teal-200/70 hover:text-white hover:bg-white/[0.06]'
                      }`}
                      title="Voice Input"
                    >
                      🎙
                    </button>

                    {/* Send Button */}
                    <button
                      onClick={() => handleSend()}
                      disabled={!input.trim() && !attachedImage}
                      className="px-4 py-1.5 rounded-lg liquid-glass-button text-white text-xs font-semibold disabled:opacity-30 transition flex items-center gap-1"
                    >
                      <span>Send</span>
                      <span>↑</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Quick Preset Cards */}
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {QUICK_ACTIONS.map((action) => (
                  <button
                    key={action.label}
                    onClick={() => handleSend(action.prompt)}
                    className="p-3.5 rounded-xl astra-card border border-teal-500/10 hover:border-teal-400/40 text-left transition flex items-center gap-3 group"
                  >
                    <span className="text-base text-teal-400 group-hover:scale-110 transition-transform">
                      {action.icon}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-teal-50 group-hover:text-white truncate">
                        {action.label}
                      </p>
                      <p className="text-[10px] text-teal-200/60 truncate">
                        {action.prompt}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Conversational Feed */
            <div className="w-full max-w-3xl flex-1 flex flex-col space-y-4">
              {messages.map((msg, i) => (
                <ChatMessage key={i} message={msg} />
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="astra-card rounded-xl px-4 py-3 flex items-center gap-2 border border-teal-500/15">
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-teal-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    <span className="text-xs font-mono text-teal-300 ml-2">SOLVEX reasoning...</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Active Chat Bottom Input */}
          {messages.length > 0 && (
            <div className="w-full max-w-3xl pt-3">
              <div className="astra-glass rounded-xl p-2.5 flex items-center gap-2 border border-teal-400/20 shadow-xl">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 text-teal-200/70 hover:text-white text-xs"
                >
                  📎
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask follow-up question..."
                  className="flex-1 bg-transparent text-white placeholder-teal-200/40 text-sm focus:outline-none px-2 font-sans"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  className="w-8 h-8 rounded-lg liquid-glass-button text-white flex items-center justify-center font-bold text-xs disabled:opacity-40 transition"
                >
                  ↑
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
