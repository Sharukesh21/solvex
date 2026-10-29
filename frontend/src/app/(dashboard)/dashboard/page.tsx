'use client';

import { useState, useRef, useEffect } from 'react';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import Link from 'next/link';
import 'katex/dist/katex.min.css';

const QUICK_ACTIONS = [
  { label: 'Create Image', icon: '🖼️', prompt: 'Visualize the 3D electric dipole field vectors and equipotential lines.' },
  { label: 'Summarize Text', icon: '📄', prompt: "Give a crisp board exam summary of Faraday's Law and Lenz's Law." },
  { label: 'Brainstorm', icon: '💡', prompt: 'Brainstorm real-world applications of resonance in RLC circuits and acoustics.' },
  { label: 'More', icon: '◫', prompt: 'Show high-yield 5-mark numerical problems for Tamil Nadu State Board Class 12.' },
];

const PROMPT_CARDS = [
  {
    title: 'Solve problem',
    subtitle: 'With step-by-step math',
    icon: '🔢',
    prompt: 'Two resistors of 6 ohm and 3 ohm are connected in parallel across 12V. Calculate current and power dissipated.',
  },
  {
    title: 'Derive formula',
    subtitle: 'Board exam theorem',
    icon: '📐',
    prompt: 'Derive the expression for the fringe width in Young’s double-slit experiment β = λD/d.',
  },
  {
    title: 'Explain concept',
    subtitle: 'In simple physical terms',
    icon: '💡',
    prompt: 'Explain Total Internal Reflection and its application in optical fibers simply.',
  },
  {
    title: 'Code / Simulate',
    subtitle: 'Three.js / Python numerical',
    icon: '⚛️',
    prompt: 'Show Python code to simulate projectile motion trajectory s = ut + 0.5gt² with plot.',
  },
];

export default function LandingDashboardPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'learn' | 'socratic' | 'solver' | 'numerical' | 'formula'>('learn');
  const [selectedModel, setSelectedModel] = useState('GPT-4o (Physics AI)');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const [speechSupported, setSpeechSupported] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSpeech = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
      setSpeechSupported(hasSpeech);
      try {
        const saved = localStorage.getItem('physicsai_chat_history');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMessages(parsed);
          }
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem('physicsai_chat_history', JSON.stringify(messages.slice(-30)));
      } catch {}
    }
  }, [messages]);

  const toggleListening = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is optimal in Google Chrome or Microsoft Edge. Your text input is always available below.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = speechLanguage;
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognition.start();
    } catch (e) {
      setIsListening(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearHistory = () => {
    setMessages([]);
    try {
      localStorage.removeItem('physicsai_chat_history');
    } catch {}
  };

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if ((!text.trim() && !attachedImage) || loading) return;

    const currentImg = attachedImage;
    const userMsg: Message = { 
      role: 'user', 
      content: text || 'Analyze this physics problem/diagram' 
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAttachedImage(null);
    setLoading(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    let accumulatedText = '';
    try {
      let streamSuccess = false;
      const stream = chatApi.streamChat(
        {
          message: text || 'Examine this attached physics diagram or handwritten formula.',
          mode: mode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        },
        abortController.signal
      );

      for await (const token of stream) {
        if (!streamSuccess) {
          streamSuccess = true;
          setMessages((prev) => [
            ...prev,
            { role: 'assistant', content: token }
          ]);
          accumulatedText = token;
        } else {
          accumulatedText += token;
          setMessages((prev) => {
            const copy = [...prev];
            const last = copy[copy.length - 1];
            if (last && last.role === 'assistant') {
              copy[copy.length - 1] = { ...last, content: accumulatedText };
            }
            return copy;
          });
        }
      }

      if (!streamSuccess) {
        const data = await chatApi.sendMessage({
          message: text || 'Examine this attached physics diagram or handwritten formula.',
          mode: mode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        });

        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.answer, sources: data.sources }
        ]);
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
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: data.answer, sources: data.sources }
        ]);
      } catch (fallbackErr) {
        setMessages((prev) => [
          ...prev,
          { role: 'assistant', content: '⚠️ Could not connect to the PhysicsAI intelligence engine.' }
        ]);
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

      {/* Top Search Bar & Header Area (Matching the uploaded image) */}
      <header className="px-6 py-3.5 flex items-center justify-between border-b border-purple-500/10 bg-[#0d0724]/60 backdrop-blur-xl z-20">
        {/* Search Bar Pill */}
        <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-full astra-card w-80 text-xs text-slate-400">
          <span>🔍</span>
          <input
            type="text"
            placeholder="Search ChatGPT..."
            className="bg-transparent border-none outline-none text-xs text-white placeholder-slate-400 w-full"
          />
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-slate-400">⌘K</span>
        </div>

        {/* Right Top Actions */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => handleSend('Start a fresh physics session')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full astra-card text-xs font-semibold text-slate-200 hover:text-white hover:border-purple-400/40 transition-all"
          >
            <span>＋</span>
            <span>New Chat</span>
          </button>

          <button
            onClick={() => setSpeechLanguage(speechLanguage === 'en-IN' ? 'ta-IN' : 'en-IN')}
            className="px-2.5 py-1.5 rounded-full astra-card text-[11px] font-mono text-purple-300 hover:text-white transition-all"
          >
            {speechLanguage === 'ta-IN' ? '🌐 தமிழ்' : '🌐 English'}
          </button>

          <button
            onClick={handleClearHistory}
            className="p-1.5 rounded-full astra-card text-xs text-slate-400 hover:text-white"
            title="Clear Chat History"
          >
            🔔
          </button>

          {/* User Avatar */}
          <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 p-[1px]">
            <div className="w-full h-full rounded-full bg-[#120a2e] flex items-center justify-center text-xs font-bold text-white">
              👤
            </div>
          </div>
        </div>
      </header>

      {/* Main 3-Column Work Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Center Canvas (Conversational View / Landing Hero) */}
        <div className="flex-1 flex flex-col overflow-y-auto px-6 py-6 items-center">
          {messages.length === 0 ? (
            /* EXACT HERO LANDING MATCHING THE REFERENCE IMAGE */
            <div className="w-full max-w-2xl flex-1 flex flex-col justify-center items-center text-center my-auto space-y-6 animate-in fade-in zoom-in-95 duration-500">
              {/* Big Centered Headline */}
              <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
                What can I help with today?
              </h1>

              {/* Main Glowing Chat Prompt Capsule */}
              <div className="w-full astra-glass rounded-3xl p-4 shadow-2xl space-y-3 border border-purple-500/25">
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
                  placeholder={
                    speechLanguage === 'ta-IN'
                      ? 'Message ChatGPT in தமிழ்...'
                      : attachedImage
                      ? 'Describe what to solve in this attached diagram...'
                      : 'Message ChatGPT...'
                  }
                  className="w-full bg-transparent text-white placeholder-slate-400 text-sm focus:outline-none resize-none px-2 font-sans"
                />

                {attachedImage && (
                  <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-purple-400/50">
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

                {/* Capsule Bottom Row: Attachment on Left, Voice Wave on Right */}
                <div className="flex items-center justify-between pt-2 border-t border-purple-500/10 px-1">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    title="Attach image / document"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white transition-colors"
                  >
                    📎
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        const cycle = ['learn', 'socratic', 'solver', 'formula'];
                        const idx = cycle.indexOf(mode);
                        setMode(cycle[(idx + 1) % cycle.length] as any);
                      }}
                      className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-[10px] font-mono text-purple-300 capitalize"
                    >
                      {mode}
                    </button>

                    <button
                      onClick={toggleListening}
                      title="Voice Speech Input"
                      className={`w-9 h-9 rounded-2xl flex items-center justify-center transition-all ${
                        isListening
                          ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/50 animate-pulse'
                          : 'bg-purple-600/80 hover:bg-purple-500 text-white shadow-md shadow-purple-600/40'
                      }`}
                    >
                      <span className="text-sm">ılı</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4 Quick Pills: Create Image, Summarize Text, Brainstorm, More */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                {QUICK_ACTIONS.map((a) => (
                  <button
                    key={a.label}
                    onClick={() => handleSend(a.prompt)}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full astra-card text-xs text-slate-300 hover:text-white hover:border-purple-400/40 shadow-sm"
                  >
                    <span>{a.icon}</span>
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>

              {/* 4 Bottom Cards matching reference image */}
              <div className="w-full grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
                {PROMPT_CARDS.map((card) => (
                  <button
                    key={card.title}
                    onClick={() => handleSend(card.prompt)}
                    className="astra-card rounded-2xl p-4 text-left flex flex-col justify-between h-28 hover:border-purple-400/40 group"
                  >
                    <div>
                      <h4 className="text-xs font-bold text-white group-hover:text-purple-300 transition-colors">
                        {card.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {card.subtitle}
                      </p>
                    </div>
                    <span className="text-sm text-slate-400 group-hover:text-purple-300">
                      {card.icon}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active Conversational Feed */
            <div className="w-full max-w-2xl flex-1 flex flex-col space-y-4">
              {messages.map((msg, i) => (
                <ChatMessage key={i} message={msg} />
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="astra-card rounded-2xl px-4 py-3 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                    <span className="text-xs font-mono text-purple-300 ml-2">Synthesizing response...</span>
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Active Chat Bottom Input */}
          {messages.length > 0 && (
            <div className="w-full max-w-2xl pt-3">
              <div className="astra-glass rounded-2xl p-2.5 flex items-center gap-2 border border-purple-500/20">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="p-1.5 text-slate-400 hover:text-white text-xs"
                >
                  📎
                </button>
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Ask follow-up question..."
                  className="flex-1 bg-transparent text-white text-sm focus:outline-none px-2"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!input.trim() || loading}
                  className="w-8 h-8 rounded-xl bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center font-bold text-xs"
                >
                  ↑
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Right Info Rail (Matching the reference image) */}
        <aside className="w-72 border-l border-purple-500/10 bg-[#0c0721]/50 backdrop-blur-2xl p-4 hidden lg:flex flex-col space-y-4 overflow-y-auto">
          {/* GPT-4o Hero Box with 3D layers illustration */}
          <div className="astra-card rounded-2xl p-4 space-y-3 border border-purple-500/20">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1">
                GPT-4o <span className="text-purple-400 text-[10px]">✦</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Our most advanced model for complex physics derivations and multimodal reasoning.
            </p>
            {/* 3D Glass Layer Art */}
            <div className="w-full h-24 rounded-xl bg-gradient-to-tr from-purple-900/40 via-indigo-800/30 to-purple-600/30 flex items-center justify-center relative overflow-hidden border border-purple-400/20">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-400 to-cyan-300 shadow-xl shadow-purple-500/50 flex items-center justify-center text-xs animate-pulse">
                🔮
              </div>
            </div>
          </div>

          {/* Capabilities Checklist */}
          <div className="astra-card rounded-2xl p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider">
              Capabilities
            </h4>
            <div className="space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">🌐 <span>Web Browsing</span></span>
                <span className="text-emerald-400 text-xs">✓</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">📊 <span>Data Analysis</span></span>
                <span className="text-emerald-400 text-xs">✓</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">🖼️ <span>Image Generation</span></span>
                <span className="text-emerald-400 text-xs">✓</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">⚡ <span>Code Interpreter</span></span>
                <span className="text-emerald-400 text-xs">✓</span>
              </div>
            </div>
          </div>

          {/* Your Activity Analytics */}
          <div className="astra-card rounded-2xl p-4 space-y-2.5">
            <h4 className="text-xs font-bold text-white font-mono uppercase tracking-wider">
              Your Activity
            </h4>
            <div className="space-y-1.5 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>Messages sent</span>
                <span className="font-mono font-bold text-white">1,231</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Responses received</span>
                <span className="font-mono font-bold text-white">1,876</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Time saved</span>
                <span className="font-mono font-bold text-purple-300">45h+</span>
              </div>
            </div>
            {/* Sparkline curve */}
            <div className="w-full h-8 pt-2">
              <div className="w-full h-full rounded-lg bg-gradient-to-r from-purple-600/30 via-indigo-500/20 to-purple-400/30 border-b-2 border-purple-400" />
            </div>
          </div>

          {/* ChatGPT Plus Upgrade Pill */}
          <div className="astra-card rounded-2xl p-3 flex items-center justify-between group cursor-pointer hover:border-purple-400/50">
            <div className="flex items-center gap-2.5">
              <span className="text-purple-400 text-base">★</span>
              <div>
                <p className="text-xs font-bold text-white">ChatGPT Plus</p>
                <p className="text-[10px] text-slate-400">Upgrade for more access</p>
              </div>
            </div>
            <span className="text-slate-400 group-hover:text-white text-xs">→</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
