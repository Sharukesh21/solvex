'use client';

import { useState, useRef, useEffect } from 'react';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import Link from 'next/link';
import 'katex/dist/katex.min.css';

const QUICK_ACTIONS = [
  { label: 'Socratic Coach', icon: '🧠', prompt: 'Guide me with questions to understand Lenz\'s Law of Electromagnetic Induction.' },
  { label: 'Direct Solver', icon: '🔢', prompt: 'Calculate the force between two charges of +2μC and -5μC placed 10 cm apart in vacuum.' },
  { label: 'Exam Derivation', icon: '📝', prompt: 'Derive the mirror formula for a concave mirror with proper sign conventions.' },
  { label: 'Tamil Explanation', icon: '🗣️', prompt: 'ஒளியின் எதிரொளிப்பு விதிகளை தமிழில் விளக்குக (Explain laws of reflection in Tamil).' },
];

const CAPABILITY_CARDS = [
  {
    title: '3D Simulation Labs',
    action: 'Open Virtual Lab',
    desc: 'Launch real-time physics experiments with particle kinematics, dynamic electric circuits, and Coulomb field vectors.',
    href: '/labs',
    icon: '🔬',
  },
  {
    title: 'Formula Bank Matrix',
    action: 'Browse Formulas',
    desc: 'Exhaustive repository of all Class 9–12 State Board equations, SI units, and derivation notes.',
    href: '/practice',
    icon: '🧮',
  },
  {
    title: 'Board Exam Challenge',
    action: 'Start 25-MCQ Quiz',
    desc: 'Interactive examination simulator calibrated to official Tamil Nadu Board grading schemes.',
    href: '/practice',
    icon: '⚡',
  },
];

export default function LandingDashboardPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<'learn' | 'socratic' | 'solver' | 'numerical' | 'formula'>('learn');
  const [selectedModel, setSelectedModel] = useState('PhysicsAI Astra v2.5');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Voice Speech Recognition Handler with cross-browser fallback
  const [speechSupported, setSpeechSupported] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSpeech = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
      setSpeechSupported(hasSpeech);
    }
  }, []);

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

  // Text to Speech playback
  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    // Clean markdown hashes/asterisks for speech
    const cleanText = text.replace(/[*#_`$]/g, '').slice(0, 400);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = speechLanguage;
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  // Image Upload File Handler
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

  const [streamingToken, setStreamingToken] = useState<string>('');
  const abortControllerRef = useRef<AbortController | null>(null);

  // Local storage persistence: restore session on initial load
  useEffect(() => {
    try {
      const saved = localStorage.getItem('physicsai_chat_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
        }
      }
    } catch {}
  }, []);

  // Sync messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      try {
        localStorage.setItem('physicsai_chat_history', JSON.stringify(messages.slice(-30)));
      } catch {}
    }
  }, [messages]);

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

    // Placeholder message for streaming response
    let accumulatedText = '';
    const assistantIndex = messages.length + 1;

    try {
      // First attempt: Real-time SSE streaming (ChatGPT / Gemini style)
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
          // Add initial empty assistant bubble once first token arrives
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

      // If stream didn't yield anything or wasn't supported, fallback to batch POST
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
          {
            role: 'assistant',
            content: data.answer,
            sources: data.sources,
          },
        ]);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;

      // Fallback to batch post on streaming failure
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
          {
            role: 'assistant',
            content: data.answer,
            sources: data.sources,
          },
        ]);
      } catch (fallbackErr) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: '⚠️ Could not connect to the PhysicsAI intelligence engine. Please check the backend connection.',
          },
        ]);
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#090d16]">
      {/* Hidden file input for image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Top Header Bar */}
      <div className="px-6 py-3 flex items-center justify-between border-b border-white/5 bg-[#0b0f19]/60 backdrop-blur-md">
        {/* Model + Mode Indicator */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-semibold text-slate-200">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            <span>{selectedModel}</span>
          </div>
          {/* Mode Selector Pills */}
          <div className="hidden md:flex items-center gap-1.5 ml-2">
            {([
              { id: 'learn',    label: 'Learn',    icon: '📖' },
              { id: 'socratic', label: 'Socratic', icon: '🧠' },
              { id: 'solver',   label: 'Solver',   icon: '🔢' },
              { id: 'formula',  label: 'Formula',  icon: '🧮' },
            ] as const).map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                  mode === m.id
                    ? 'bg-indigo-600/80 text-white border border-indigo-400/50'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08] border border-white/5'
                }`}
              >
                {m.icon} {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          {/* Language Toggle */}
          <button
            onClick={() => setSpeechLanguage(speechLanguage === 'en-IN' ? 'ta-IN' : 'en-IN')}
            className="px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-mono font-semibold text-slate-300 transition-all"
          >
            {speechLanguage === 'ta-IN' ? '🌐 தமிழ்' : '🌐 English'}
          </button>
          <Link
            href="/labs"
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-slate-300 transition-all"
          >
            Labs 🔬
          </Link>
          <button
            onClick={handleClearHistory}
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-semibold text-slate-300 transition-all"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Main Chat / Hero Container */}
      <div className="flex-1 overflow-y-auto px-4 py-8 flex flex-col items-center">
        {messages.length === 0 ? (
          /* Landing Hero (Astra Style) */
          <div className="w-full max-w-3xl flex-1 flex flex-col justify-center items-center text-center my-auto space-y-7 animate-in fade-in zoom-in-95 duration-500">
            {/* Cosmic Orb */}
            <div className="relative group">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-cyan-400 p-[2px] shadow-2xl shadow-indigo-500/40 animate-pulse">
                <div className="w-full h-full bg-[#080c16] rounded-full flex items-center justify-center text-4xl shadow-inner">
                  🔮
                </div>
              </div>
              <div className="absolute inset-0 rounded-full bg-purple-500/20 blur-xl -z-10 group-hover:blur-2xl transition-all" />
            </div>

            <div className="space-y-2">
              <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">
                Ready to Explore Physics?
              </h1>
              <p className="text-slate-400 text-sm md:text-base max-w-lg mx-auto font-sans">
                AI Tutor for Class 6–12 · Socratic Coaching · Vision OCR · Voice Input · Tamil Support
              </p>
            </div>

            {/* Quick Action Chips */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {QUICK_ACTIONS.map((action) => (
                <button
                  key={action.label}
                  onClick={() => handleSend(action.prompt)}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 hover:border-indigo-400/30 text-xs font-medium text-slate-300 hover:text-white transition-all shadow-sm"
                >
                  <span>{action.icon}</span>
                  <span>{action.label}</span>
                </button>
              ))}
            </div>

            {/* Landing Input Capsule */}
            <div className="w-full">
              <ChatCapsule
                input={input}
                setInput={setInput}
                loading={loading}
                mode={mode}
                setMode={setMode}
                attachedImage={attachedImage}
                setAttachedImage={setAttachedImage}
                isListening={isListening}
                speechLanguage={speechLanguage}
                onMicClick={toggleListening}
                onImageClick={() => fileInputRef.current?.click()}
                onSend={() => handleSend()}
                rows={3}
              />
            </div>

            {/* Capability Cards */}
            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
              {CAPABILITY_CARDS.map((card) => (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group liquid-glass-card rounded-2xl p-5 text-left flex flex-col justify-between transition-all hover:border-indigo-500/40"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-2xl">{card.icon}</span>
                      <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-slate-300 group-hover:text-indigo-300">
                        {card.action}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        ) : (
          /* Active Chat View */
          <div className="w-full max-w-3xl flex-1 flex flex-col space-y-4">
            {messages.map((msg, i) => (
              <div key={i} className="group relative">
                <ChatMessage message={msg} />
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => speakText(msg.content)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-slate-400 hover:text-white border border-white/10"
                    title="Read aloud"
                  >
                    🔊
                  </button>
                )}
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="liquid-glass-card rounded-2xl px-5 py-4 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="text-xs font-mono text-slate-400 ml-2">
                    {mode === 'socratic' ? 'Formulating guiding question...' : mode === 'solver' ? 'Computing step-by-step solution...' : 'Synthesizing Physics Concept...'}
                  </span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Floating Bottom Input Bar (Active Chat only) */}
      {messages.length > 0 && (
        <div className="p-4 border-t border-white/5 bg-[#0b0f19]/80 backdrop-blur-xl flex justify-center">
          <div className="w-full max-w-3xl">
            <ChatCapsule
              input={input}
              setInput={setInput}
              loading={loading}
              mode={mode}
              setMode={setMode}
              attachedImage={attachedImage}
              setAttachedImage={setAttachedImage}
              isListening={isListening}
              speechLanguage={speechLanguage}
              onMicClick={toggleListening}
              onImageClick={() => fileInputRef.current?.click()}
              onSend={() => handleSend()}
              rows={1}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Reusable Chat Capsule Component ──────────────────────────────────────────
function ChatCapsule({
  input, setInput, loading, mode, setMode,
  attachedImage, setAttachedImage,
  isListening, speechLanguage,
  onMicClick, onImageClick, onSend, rows,
}: {
  input: string;
  setInput: (v: string) => void;
  loading: boolean;
  mode: string;
  setMode: (m: any) => void;
  attachedImage: string | null;
  setAttachedImage: (v: string | null) => void;
  isListening: boolean;
  speechLanguage: string;
  onMicClick: () => void;
  onImageClick: () => void;
  onSend: () => void;
  rows: number;
}) {
  const MODES = [
    { id: 'learn', icon: '📖' }, { id: 'socratic', icon: '🧠' },
    { id: 'solver', icon: '🔢' }, { id: 'formula', icon: '🧮' },
  ];

  return (
    <div className="liquid-glass rounded-2xl p-3 border border-white/10 shadow-2xl space-y-2">
      {/* Attached Image Preview */}
      {attachedImage && (
        <div className="relative w-20 h-20 rounded-xl overflow-hidden border border-indigo-400/40">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={attachedImage} alt="Attached" className="w-full h-full object-cover" />
          <button
            onClick={() => setAttachedImage(null)}
            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white text-[9px] flex items-center justify-center hover:bg-red-500/80 transition-colors"
          >
            ✕
          </button>
        </div>
      )}

      <textarea
        rows={rows}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            onSend();
          }
        }}
        placeholder={
          speechLanguage === 'ta-IN'
            ? 'இயற்பியல் கேள்வி கேளுங்கள்...'
            : attachedImage
            ? 'Describe what to analyze in this image...'
            : 'Ask anything about Tamil Nadu Board Physics...'
        }
        className="w-full bg-transparent text-white placeholder-slate-500 text-sm focus:outline-none resize-none px-2 py-1 font-sans"
      />

      <div className="flex items-center justify-between pt-1.5 border-t border-white/5 px-1">
        {/* Left — Mode & Tools */}
        <div className="flex items-center gap-1.5">
          {/* Mode Cycle */}
          <button
            onClick={() => {
              const cycle = ['learn', 'socratic', 'solver', 'formula', 'numerical'];
              const idx = cycle.indexOf(mode);
              setMode(cycle[(idx + 1) % cycle.length] as any);
            }}
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/5 hover:bg-indigo-600/30 border border-white/10 hover:border-indigo-400/40 text-[10px] font-semibold text-indigo-300 transition-all"
          >
            {MODES.find(m => m.id === mode)?.icon ?? '📖'}
            <span className="capitalize">{mode}</span>
          </button>

          {/* Image Upload Button */}
          <button
            onClick={onImageClick}
            title="Attach physics image / diagram for OCR"
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-all border ${
              attachedImage
                ? 'bg-cyan-500/30 border-cyan-400/50 text-cyan-300'
                : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white hover:border-indigo-400/40'
            }`}
          >
            📎
          </button>

          {/* Voice Mic Button */}
          <button
            onClick={onMicClick}
            title={`Voice input (${speechLanguage === 'ta-IN' ? 'Tamil' : 'English'})`}
            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-all border ${
              isListening
                ? 'bg-red-500/30 border-red-400/60 text-red-300 animate-pulse'
                : 'bg-white/[0.04] border-white/10 text-slate-400 hover:text-white hover:border-indigo-400/40'
            }`}
          >
            🎤
          </button>
        </div>

        {/* Right — Send Button */}
        <button
          onClick={onSend}
          disabled={(!input.trim() && !attachedImage) || loading}
          className="liquid-glass-button w-9 h-9 rounded-xl flex items-center justify-center text-white disabled:opacity-40 transition-transform active:scale-95 font-bold text-base"
        >
          ↑
        </button>
      </div>
    </div>
  );
}
