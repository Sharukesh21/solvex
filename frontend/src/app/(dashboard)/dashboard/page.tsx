'use client';

import { useState, useRef, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { prefilterHandwrittenImage } from '@/utils/imagePrefilter';
import { ChatHistoryDrawer } from '@/components/chat/ChatHistoryDrawer';
import { Square, RotateCcw, Clock } from 'lucide-react';

interface SlashCommand {
  command: '/derive' | '/solve' | '/concept' | '/pyq';
  mode: 'derive' | 'solve' | 'concept' | 'pyq';
  label: string;
  icon: string;
  description: string;
  samplePrompt: string;
  bg: string;
  badgeBg: string;
}

const SLASH_COMMANDS: SlashCommand[] = [
  {
    command: '/derive',
    mode: 'derive',
    label: 'Step-by-Step Derivation',
    icon: '📐',
    description: 'Rigorous step-by-step mathematical & board derivations',
    samplePrompt: "Derive the expression for the fringe width in Young's double-slit experiment β = λD/d.",
    bg: 'var(--dp-color-surface-support)',
    badgeBg: 'rgba(168,230,207,0.4)',
  },
  {
    command: '/solve',
    mode: 'solve',
    label: 'Numerical Solver',
    icon: '🔢',
    description: 'SI numerical calculation, given values, formulas, & final units',
    samplePrompt: 'Two resistors of 6 ohm and 3 ohm are connected in parallel across 12V. Calculate current and power dissipated.',
    bg: 'var(--dp-color-surface-compare)',
    badgeBg: 'rgba(218,210,245,0.4)',
  },
  {
    command: '/concept',
    mode: 'concept',
    label: 'Conceptual Clarifier',
    icon: '💡',
    description: 'Crystal-clear physical intuition, real-world examples, & diagrams',
    samplePrompt: 'Explain Total Internal Reflection and its application in optical fibers simply.',
    bg: 'var(--dp-color-surface-warm)',
    badgeBg: 'rgba(255,234,167,0.4)',
  },
  {
    command: '/pyq',
    mode: 'pyq',
    label: 'Board Exam PYQ',
    icon: '📜',
    description: 'Tamil Nadu State Board & CBSE high-yield question blueprints',
    samplePrompt: 'Show the most frequent 5-mark physics questions for Tamil Nadu State Board Class 12.',
    bg: 'var(--dp-color-surface-cool)',
    badgeBg: 'rgba(181,234,215,0.4)',
  },
];

function LandingDashboardPageInner() {
  const searchParams = useSearchParams();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const autoSentRef = useRef(false);
  const [mode, setMode] = useState<'learn' | 'socratic' | 'solver' | 'numerical' | 'formula' | 'derive' | 'solve' | 'concept' | 'pyq'>('learn');
  const [activeCommand, setActiveCommand] = useState<SlashCommand | null>(null);
  const [showSlashMenu, setShowSlashMenu] = useState(false);
  const [slashFilter, setSlashFilter] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [speechLanguage, setSpeechLanguage] = useState<'en-IN' | 'ta-IN'>('en-IN');
  const [isListening, setIsListening] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [lastUserPrompt, setLastUserPrompt] = useState('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSendRef = useRef<(overridePrompt?: string, overrideMode?: string) => Promise<void>>(async () => {});

  // Auto-send prompt from study planner or restore session from chat-history
  useEffect(() => {
    if (autoSentRef.current) return;
    const prompt = searchParams.get('prompt') || searchParams.get('query');
    const sessionId = searchParams.get('sessionId');

    if (sessionId) {
      autoSentRef.current = true;
      (async () => {
        try {
          setActiveSessionId(sessionId);
          const { featuresApi } = await import('@/api/features');
          const sessionMsgs = await featuresApi.getSessionMessages(sessionId);
          if (sessionMsgs && sessionMsgs.length > 0) {
            setMessages(
              sessionMsgs.map((m) => ({
                role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                content: m.content,
              }))
            );
          }
        } catch (err) {
          console.error('Failed to restore session:', err);
        }
      })();
      return;
    }

    if (prompt) {
      autoSentRef.current = true;
      // Small delay so component is fully mounted before sending
      setTimeout(() => {
        setInput(prompt);
        handleSendRef.current(prompt, 'learn');
        setInput('');
      }, 400);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const processedBase64 = await prefilterHandwrittenImage(file);
      setAttachedImage(processedBase64);
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    } finally {
      // Reset input value so re-selecting same file triggers onChange
      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const processedBase64 = await prefilterHandwrittenImage(file);
      setAttachedImage(processedBase64);
    } catch {
      const reader = new FileReader();
      reader.onload = (event) => {
        setAttachedImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          try {
            const processedBase64 = await prefilterHandwrittenImage(file);
            setAttachedImage(processedBase64);
          } catch {
            const reader = new FileReader();
            reader.onload = (event) => {
              setAttachedImage(event.target?.result as string);
            };
            reader.readAsDataURL(file);
          }
          break;
        }
      }
    }
  };

  const toggleListening = () => {
    if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
      alert('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
      return;
    }
    type SpeechRecEvent = { results: { [index: number]: { [index: number]: { transcript: string } } } };
    type SpeechRecCtor = new () => {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      start: () => void;
      stop: () => void;
      onresult: (event: SpeechRecEvent) => void;
      onerror: () => void;
      onend: () => void;
    };
    const win = window as unknown as { SpeechRecognition?: SpeechRecCtor; webkitSpeechRecognition?: SpeechRecCtor };
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    const recognition = new SpeechRecognition();
    recognition.lang = speechLanguage;
    recognition.continuous = false;
    recognition.interimResults = false;

    if (!isListening) {
      setIsListening(true);
      recognition.start();
      recognition.onresult = (event: SpeechRecEvent) => {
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

  const handleInputChange = (val: string) => {
    setInput(val);
    if (val.startsWith('/')) {
      const query = val.slice(1).split(' ')[0].toLowerCase();
      // If user has not typed a space yet, show slash autocomplete
      if (!val.includes(' ')) {
        setShowSlashMenu(true);
        setSlashFilter(query);
        return;
      }
    }
    setShowSlashMenu(false);
  };

  const selectSlashCommand = (cmd: SlashCommand) => {
    setActiveCommand(cmd);
    setMode(cmd.mode);
    setShowSlashMenu(false);
    // If input was just "/...", clear it so user can type prompt directly with the badge active
    if (input.startsWith('/') && !input.includes(' ')) {
      setInput('');
    }
  };

  const handleSend = async (overridePrompt?: string, overrideMode?: string) => {
    let rawText = overridePrompt !== undefined ? overridePrompt : input.trim();
    if (!rawText && !attachedImage) return;

    let targetMode = overrideMode || (activeCommand ? activeCommand.mode : mode);

    // Also parse inline slash commands typed by user: e.g. "/solve Calculate current..."
    if (rawText.startsWith('/')) {
      const match = rawText.match(/^\/([a-zA-Z0-9_-]+)(?:\s+([\s\S]*))?$/);
      if (match) {
        const cmdName = '/' + match[1].toLowerCase();
        const found = SLASH_COMMANDS.find((c) => c.command === cmdName);
        if (found) {
          targetMode = found.mode;
          rawText = (match[2] || '').trim();
          if (!rawText && !attachedImage) {
            // User just typed the command without text; set active command badge and prompt user
            setActiveCommand(found);
            setMode(found.mode);
            setInput('');
            return;
          }
        }
      }
    }

    const currentImg = attachedImage;
    setLastUserPrompt(rawText);
    setInput('');
    setAttachedImage(null);
    setShowSlashMenu(false);

    const userMsg: Message = { role: 'user', content: rawText, image: currentImg || undefined };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      abortControllerRef.current = new AbortController();
      let streamedResponse = '';
      setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

      const stream = chatApi.streamChat(
        {
          message: rawText || 'Examine this attached physics diagram or handwritten formula.',
          mode: targetMode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        },
        abortControllerRef.current.signal,
      );

      for await (const token of stream) {
        streamedResponse += token;
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') last.content = streamedResponse;
          return updated;
        });
      }

      if (!streamedResponse) {
        const data = await chatApi.sendMessage({
          message: rawText || 'Examine this attached physics diagram or handwritten formula.',
          mode: targetMode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: currentImg,
        });
        streamedResponse = data.answer;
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

      // Auto-save session & messages to database (Phase 1)
      if (streamedResponse) {
        try {
          const { featuresApi } = await import('@/api/features');
          const savedMsg = await featuresApi.saveMessage(activeSessionId, 'user', rawText);
          if (savedMsg && savedMsg.session_id) {
            setActiveSessionId(savedMsg.session_id);
            await featuresApi.saveMessage(savedMsg.session_id, 'assistant', streamedResponse);
          }
        } catch (saveErr) {
          console.warn('Auto-save message error:', saveErr);
        }
      }
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') return;
      try {
        const data = await chatApi.sendMessage({
          message: rawText || 'Examine this attached physics diagram or handwritten formula.',
          mode: targetMode,
          student_class: null,
          language: speechLanguage === 'ta-IN' ? 'tamil' : 'english',
          image_base64: attachedImage,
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
      } catch {
        setMessages((prev) => {
          const updated = [...prev];
          const last = updated[updated.length - 1];
          if (last && last.role === 'assistant') {
            last.content = '⚠️ Connection to the EV AI Engine is currently offline. Please ensure the backend server is running on port 8000.';
          }
          return updated;
        });
      }
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setLoading(false);
    }
  };

  const handleRegenerate = () => {
    if (lastUserPrompt && !loading) {
      // Remove last assistant message
      setMessages((prev) => {
        if (prev.length > 0 && prev[prev.length - 1].role === 'assistant') {
          return prev.slice(0, -1);
        }
        return prev;
      });
      handleSend(lastUserPrompt);
    }
  };

  const clayCard = {
    background: 'var(--dp-color-surface)',
    borderRadius: 'var(--dp-radius-surface)',
    boxShadow:
      '0 8px 32px -4px rgba(56,49,57,0.14), inset 2px 2px 6px rgba(255,255,255,0.70), inset -2px -2px 6px rgba(56,49,57,0.10)',
    color: 'var(--dp-color-ink)',
  } as React.CSSProperties;

  return (
    <div
      className="flex-1 flex flex-col h-screen overflow-hidden"
      style={{ background: 'var(--dp-color-ground)', fontFamily: 'var(--dp-typography-face)' }}
    >
      {/* Hidden file input: supports Images, PDF, TXT, DOCX, CSV */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,.pdf,.txt,.docx,.csv,.json"
        onChange={handleImageUpload}
        className="hidden"
        aria-label="Upload document, diagram or image"
      />

      {/* Top Header */}
      <header
        className="px-6 py-3.5 flex items-center justify-between z-20"
        style={{
          background: 'var(--dp-color-surface)',
          boxShadow: '0 2px 12px -4px rgba(56,49,57,0.10), inset 0 -2px 6px rgba(255,255,255,0.60)',
        }}
      >
        <div className="flex items-center gap-3">
          <span
            className="text-xs font-bold px-3 py-1"
            style={{
              borderRadius: 'var(--dp-radius-control)',
              background: 'var(--dp-color-accent)',
              color: 'var(--dp-color-ink)',
              boxShadow: '0 3px 10px -3px rgba(56,49,57,0.16), inset 2px 2px 4px rgba(255,255,255,0.65), inset -1px -1px 3px rgba(56,49,57,0.10)',
            }}
          >
            EV 2.5
          </span>
          <span style={{ color: 'var(--dp-color-ink-secondary)', fontSize: 'var(--dp-typography-small)' }}>
            Physics Tutor &amp; Research Engine
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Reasoning Mode Selector (ChatGPT / Gemini / DeepSeek style) */}
          <div className="flex items-center rounded-xl bg-black/5 p-0.5 text-xs font-semibold">
            <button
              onClick={() => setMode('learn')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                mode === 'learn' || mode === 'concept'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Instant Concept Tutor"
            >
              ✦ Tutor
            </button>
            <button
              onClick={() => setMode('socratic')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                mode === 'socratic'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Deep Thinking & Socratic Guidance"
            >
              🧠 Thinking
            </button>
            <button
              onClick={() => setMode('solve')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                mode === 'solve' || mode === 'numerical'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Mathematical SI Solver"
            >
              🔢 Solver
            </button>
            <button
              onClick={() => setMode('derive')}
              className={`px-2.5 py-1 rounded-lg transition-all ${
                mode === 'derive'
                  ? 'bg-white text-gray-900 shadow-xs font-bold'
                  : 'text-gray-500 hover:text-gray-900'
              }`}
              title="Step-by-step Mathematical Derivation"
            >
              📐 Derive
            </button>
          </div>

          <button
            onClick={() => setShowHistoryDrawer(true)}
            className="clay-btn clay-btn-surface flex items-center gap-1.5"
            style={{ padding: '0.45em 1em', fontSize: 'var(--dp-typography-metadata)' }}
            title="View Past Sessions"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>History</span>
          </button>

          <button
            onClick={() => setMessages([])}
            className="clay-btn clay-btn-surface"
            style={{ padding: '0.45em 1em', fontSize: 'var(--dp-typography-metadata)' }}
          >
            ＋ New Session
          </button>

          <button
            onClick={() => setSpeechLanguage(speechLanguage === 'en-IN' ? 'ta-IN' : 'en-IN')}
            className="clay-btn clay-btn-compare"
            style={{ padding: '0.45em 1em', fontSize: 'var(--dp-typography-metadata)' }}
          >
            {speechLanguage === 'ta-IN' ? '🌐 தமிழ்' : '🌐 English'}
          </button>
        </div>
      </header>

      {/* Main Workspace with Drag & Drop */}
      <div
        className="flex-1 flex overflow-hidden"
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
      >
        <div className="flex-1 flex flex-col justify-between items-center p-5 md:p-7 overflow-y-auto gap-5">

          {messages.length === 0 ? (
            /* Welcome / Zero-state layout */
            <div className="flex-1 flex flex-col justify-center max-w-4xl w-full space-y-5 my-auto py-4">

              {/* Hero cushion row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Hero pink cushion */}
                <div
                  className="md:col-span-2 p-6 flex flex-col justify-between"
                  style={{
                    ...clayCard,
                    background: 'var(--dp-color-accent)',
                  }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: 'var(--dp-color-surface-support)' }}
                    />
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      AI Intelligence Core
                    </span>
                  </div>
                  <div className="my-4">
                    <h1
                      className="text-2xl sm:text-3xl font-black tracking-tight leading-tight"
                      style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.03em' }}
                    >
                      Physics problem solver &amp; research bench
                    </h1>
                    <p
                      className="text-sm mt-2 leading-relaxed"
                      style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}
                    >
                      Derive state board laws, compute multi-step numericals with SI units, or upload handwritten equations.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--dp-color-ink)' }}>
                    <span>TN State Board 6–12</span>
                    <span>·</span>
                    <span>LaTeX &amp; Step-by-Step</span>
                  </div>
                </div>

                {/* Stats cushion */}
                <div
                  className="p-6 flex flex-col justify-between"
                  style={{
                    ...clayCard,
                    background: 'var(--dp-color-surface-support)',
                  }}
                >
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                    Fast Telemetry
                  </span>
                  <div>
                    <div
                      className="text-4xl font-black tracking-tight"
                      style={{ color: 'var(--dp-color-ink)', letterSpacing: '-0.04em' }}
                    >
                      28 Labs
                    </div>
                    <p className="text-xs mt-1" style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: 'var(--dp-typography-reading-leading)' }}>
                      Calibrated interactive 3D simulations with RK4 &amp; Verlet
                    </p>
                  </div>
                  <div className="text-xs font-semibold flex items-center gap-1.5" style={{ color: 'var(--dp-color-ink)' }}>
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: 'var(--dp-color-ink)' }}
                    />
                    Active Engine
                  </div>
                </div>
              </div>

              {/* Input cushion */}
              <div
                className="p-5 relative"
                style={clayCard}
              >
                {/* Active Command Pill Badge */}
                {activeCommand && (
                  <div className="flex items-center gap-2 mb-3">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold"
                      style={{
                        borderRadius: 'var(--dp-radius-control)',
                        background: activeCommand.bg,
                        color: 'var(--dp-color-ink)',
                        boxShadow: '0 2px 8px -2px rgba(56,49,57,0.15)',
                      }}
                    >
                      <span>{activeCommand.icon}</span>
                      <span>{activeCommand.command}</span>
                      <span className="opacity-70 font-medium">({activeCommand.label})</span>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCommand(null);
                          setMode('learn');
                        }}
                        className="ml-1 text-xs hover:opacity-100 opacity-60 font-black cursor-pointer"
                        title="Remove command mode"
                      >
                        ✕
                      </button>
                    </span>
                    <span className="text-[11px]" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      AI is in <strong style={{ color: 'var(--dp-color-ink)' }}>{activeCommand.label}</strong> mode
                    </span>
                  </div>
                )}

                {/* Slash autocomplete menu popup */}
                {showSlashMenu && (
                  <div
                    className="absolute left-5 right-5 bottom-full mb-2 z-50 p-2 shadow-2xl"
                    style={{
                      ...clayCard,
                      background: 'var(--dp-color-surface)',
                      border: '1px solid rgba(56,49,57,0.10)',
                      maxHeight: '260px',
                      overflowY: 'auto',
                    }}
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider px-3 py-1.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      AI Commands (ChatGPT / Gemini style)
                    </div>
                    {SLASH_COMMANDS.filter((cmd) =>
                      cmd.command.toLowerCase().includes(slashFilter) ||
                      cmd.label.toLowerCase().includes(slashFilter)
                    ).map((cmd) => (
                      <button
                        key={cmd.command}
                        type="button"
                        onClick={() => selectSlashCommand(cmd)}
                        className="w-full text-left p-2.5 rounded-xl flex items-center justify-between hover:bg-black/5 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-xl p-1.5 rounded-lg" style={{ background: cmd.bg }}>
                            {cmd.icon}
                          </span>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold" style={{ color: 'var(--dp-color-ink)' }}>
                                {cmd.command}
                              </span>
                              <span className="text-xs font-semibold px-2 py-0.5 rounded-md" style={{ background: cmd.bg, color: 'var(--dp-color-ink)' }}>
                                {cmd.label}
                              </span>
                            </div>
                            <p className="text-xs" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                              {cmd.description}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-gray-400 font-mono">↵ Apply</span>
                      </button>
                    ))}
                  </div>
                )}

                <label htmlFor="main-input" className="sr-only">Physics question or formula</label>
                <textarea
                  id="main-input"
                  rows={Math.min(6, Math.max(2, input.split('\n').length))}
                  value={input}
                  onChange={(e) => handleInputChange(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                  placeholder={
                    activeCommand
                      ? `Type problem for ${activeCommand.label} (e.g. "${activeCommand.samplePrompt.slice(0, 45)}…")`
                      : "Ask physics question, paste screenshots (Ctrl+V), or type / for commands (/derive, /solve)…"
                  }
                  className="w-full bg-transparent resize-none px-2 focus:outline-none transition-[height] duration-100"
                  style={{
                    color: 'var(--dp-color-ink)',
                    fontSize: 'var(--dp-typography-body)',
                    fontFamily: 'var(--dp-typography-face)',
                    lineHeight: 'var(--dp-typography-reading-leading)',
                  }}
                />

                {attachedImage && (
                  <div
                    className="relative w-16 h-16 overflow-hidden mb-2 ml-2 mt-2"
                    style={{ borderRadius: '14px', border: '2px solid rgba(56,49,57,0.15)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachedImage} alt="Attachment" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setAttachedImage(null)}
                      className="absolute top-0.5 right-0.5 w-5 h-5 flex items-center justify-center text-[10px] font-bold"
                      style={{
                        borderRadius: '50%',
                        background: 'var(--dp-color-surface-warm)',
                        color: 'var(--dp-color-ink)',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                      aria-label="Remove attachment"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div
                  className="flex items-center justify-between pt-3 px-1"
                  style={{ borderTop: '1px solid rgba(56,49,57,0.10)' }}
                >
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="clay-btn clay-btn-surface"
                    style={{ padding: '0.4em 0.9em', fontSize: 'var(--dp-typography-caption)' }}
                    title="Attach Diagram or Image"
                  >
                    <span>📎</span>
                    <span>Upload Diagram</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <label htmlFor="mode-select" className="sr-only">AI Mode</label>
                    <select
                      id="mode-select"
                      value={mode}
                      onChange={(e) => {
                        const newMode = e.target.value as typeof mode;
                        setMode(newMode);
                        const match = SLASH_COMMANDS.find((c) => c.mode === newMode);
                        setActiveCommand(match || null);
                      }}
                      className="clay-select"
                    >
                      <option value="learn">Concept Tutor</option>
                      <option value="derive">/derive Step-by-Step</option>
                      <option value="solve">/solve Numerical Solver</option>
                      <option value="concept">/concept Intuition</option>
                      <option value="pyq">/pyq Board Exam</option>
                      <option value="solver">Direct Solver</option>
                      <option value="socratic">Socratic Coach</option>
                      <option value="formula">Formula Matrix</option>
                    </select>

                    <button
                      onClick={toggleListening}
                      title={isListening ? 'Stop listening' : 'Voice Input'}
                      aria-pressed={isListening}
                      className="clay-btn"
                      style={{
                        padding: '0.45em 0.75em',
                        fontSize: '14px',
                        background: isListening ? 'var(--dp-color-surface-warm)' : 'var(--dp-color-surface-cool)',
                      }}
                    >
                      🎙
                    </button>

                    <button
                      onClick={() => handleSend()}
                      disabled={!input.trim() && !attachedImage}
                      className="clay-btn"
                      style={{ padding: '0.45em 1.1em', fontSize: 'var(--dp-typography-small)' }}
                      aria-label="Send message"
                    >
                      <span>{activeCommand ? activeCommand.command : 'Solve'}</span>
                      <span aria-hidden>↑</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Slash Command Cards (ChatGPT / Gemini /command Cards) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SLASH_COMMANDS.map((action) => (
                  <button
                    key={action.command}
                    onClick={() => {
                      setActiveCommand(action);
                      setMode(action.mode);
                      // Pre-fill or immediately trigger sample derivation/numerical
                      setInput(action.samplePrompt);
                    }}
                    className={`p-4 text-left flex flex-col justify-between h-34 transition-all focus-visible:outline focus-visible:outline-3 focus-visible:outline-[var(--dp-color-ink)] ${
                      activeCommand?.command === action.command ? 'ring-2 ring-[var(--dp-color-ink)] scale-[1.02]' : ''
                    }`}
                    style={{
                      borderRadius: 'var(--dp-radius-surface)',
                      background: action.bg,
                      boxShadow:
                        '0 6px 20px -4px rgba(56,49,57,0.14), inset 2px 2px 5px rgba(255,255,255,0.68), inset -2px -2px 5px rgba(56,49,57,0.10)',
                      color: 'var(--dp-color-ink)',
                      border: 'none',
                      cursor: 'pointer',
                      fontFamily: 'var(--dp-typography-face)',
                      transition: 'transform var(--dp-motion-interaction) ease, box-shadow var(--dp-motion-interaction) ease',
                    }}
                    onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                    onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = ''; }}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-xl">{action.icon}</span>
                      <span
                        className="text-[11px] font-black px-2 py-0.5 rounded-full font-mono"
                        style={{ background: 'rgba(255,255,255,0.7)', color: 'var(--dp-color-ink)' }}
                      >
                        {action.command}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--dp-color-ink)' }}>
                        {action.label}
                      </p>
                      <p
                        className="text-[11px] line-clamp-2 mt-0.5"
                        style={{ color: 'var(--dp-color-ink-secondary)', lineHeight: '1.4' }}
                      >
                        {action.samplePrompt}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            /* Active chat feed */
            <div className="w-full max-w-3xl flex-1 flex flex-col space-y-4">
              {messages.map((msg, i) => (
                <ChatMessage
                  key={i}
                  message={msg}
                  onSelectPrompt={(prompt) => {
                    handleSend(prompt);
                  }}
                  onEditPrompt={(newPrompt) => {
                    // Fork / branch conversation from this edited user prompt
                    setMessages((prev) => prev.slice(0, i));
                    handleSend(newPrompt);
                  }}
                  isStreaming={loading && i === messages.length - 1}
                />
              ))}
              {loading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
                <div className="flex justify-start mb-6">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs mr-3.5 flex-shrink-0 font-bold shadow-sm select-none"
                    style={{
                      background: 'linear-gradient(135deg, #10a37f 0%, #0d8a6c 100%)',
                      color: '#ffffff',
                    }}
                  >
                    ✦
                  </div>
                  <div className="flex items-center gap-1.5 py-1">
                    <span className="w-2 h-2 rounded-full animate-pulse bg-emerald-500" />
                    <span className="w-2 h-2 rounded-full animate-pulse bg-emerald-500 delay-150" />
                    <span className="w-2 h-2 rounded-full animate-pulse bg-emerald-500 delay-300" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}

          {/* Active chat bottom input */}
          {messages.length > 0 && (
            <div className="w-full max-w-3xl pt-2">
              <div
                className="relative"
                style={{
                  borderRadius: 'var(--dp-radius-surface)',
                  background: 'var(--dp-color-surface)',
                  boxShadow:
                    '0 6px 24px -4px rgba(56,49,57,0.14), inset 2px 2px 5px rgba(255,255,255,0.68), inset -2px -2px 5px rgba(56,49,57,0.10)',
                }}
              >
                {/* Slash autocomplete for chat input */}
                {showSlashMenu && (
                  <div
                    className="absolute left-0 right-0 bottom-full mb-2 z-50 p-2 shadow-2xl"
                    style={{
                      borderRadius: 'var(--dp-radius-surface)',
                      background: 'var(--dp-color-surface)',
                      border: '1px solid rgba(56,49,57,0.10)',
                      maxHeight: '240px',
                      overflowY: 'auto',
                    }}
                  >
                    <div className="text-[11px] font-bold uppercase tracking-wider px-3 py-1" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                      AI Commands
                    </div>
                    {SLASH_COMMANDS.filter((cmd) =>
                      cmd.command.toLowerCase().includes(slashFilter) ||
                      cmd.label.toLowerCase().includes(slashFilter)
                    ).map((cmd) => (
                      <button
                        key={cmd.command}
                        type="button"
                        onClick={() => selectSlashCommand(cmd)}
                        className="w-full text-left p-2 rounded-lg flex items-center gap-2.5 hover:bg-black/5 transition-colors cursor-pointer"
                      >
                        <span className="text-lg p-1 rounded-md" style={{ background: cmd.bg }}>{cmd.icon}</span>
                        <div>
                          <span className="text-xs font-bold" style={{ color: 'var(--dp-color-ink)' }}>{cmd.command}</span>
                          <span className="text-xs ml-1.5" style={{ color: 'var(--dp-color-ink-secondary)' }}>{cmd.label}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Active command badge in chat bar */}
                {activeCommand && (
                  <div className="flex items-center gap-2 px-3 pt-2.5">
                    <span
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-bold rounded-full"
                      style={{ background: activeCommand.bg, color: 'var(--dp-color-ink)' }}
                    >
                      {activeCommand.icon} {activeCommand.command}
                      <button
                        type="button"
                        onClick={() => { setActiveCommand(null); setMode('learn'); }}
                        className="ml-0.5 opacity-60 hover:opacity-100 cursor-pointer"
                      >✕</button>
                    </span>
                  </div>
                )}

                {/* Active chat attachment preview */}
                {attachedImage && (
                  <div
                    className="relative w-16 h-16 overflow-hidden mb-2 ml-3 mt-2"
                    style={{ borderRadius: '12px', border: '2px solid rgba(56,49,57,0.15)' }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={attachedImage} alt="Attachment" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setAttachedImage(null)}
                      className="absolute top-0.5 right-0.5 w-5 h-5 flex items-center justify-center text-[10px] font-bold"
                      style={{
                        borderRadius: '50%',
                        background: 'var(--dp-color-surface-warm)',
                        color: 'var(--dp-color-ink)',
                        border: 'none',
                        cursor: 'pointer',
                      }}
                      aria-label="Remove attachment"
                    >
                      ✕
                    </button>
                  </div>
                )}

                <div className="p-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 text-base hover:opacity-80 transition cursor-pointer"
                    style={{ color: 'var(--dp-color-ink-secondary)', background: 'none', border: 'none' }}
                    title="Attach Physics Diagram or Image"
                    aria-label="Attach image"
                  >
                    📎
                  </button>
                  <label htmlFor="chat-input" className="sr-only">Follow-up question</label>
                  <input
                    id="chat-input"
                    type="text"
                    value={input}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onPaste={handlePaste}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder={activeCommand ? `${activeCommand.command} — type your question…` : "Ask follow-up or paste screenshot (Ctrl+V)…"}
                    className="flex-1 bg-transparent focus:outline-none"
                    style={{
                      color: 'var(--dp-color-ink)',
                      fontSize: 'var(--dp-typography-small)',
                      fontFamily: 'var(--dp-typography-face)',
                    }}
                  />

                  {/* Stop Generating Button (ChatGPT / Gemini style) */}
                  {loading ? (
                    <button
                      type="button"
                      onClick={handleStopGenerating}
                      className="h-9 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition cursor-pointer"
                      title="Stop generating"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      {messages.length > 0 && (
                        <button
                          type="button"
                          onClick={handleRegenerate}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-800 hover:bg-black/5 rounded-xl transition cursor-pointer"
                          title="Regenerate response"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleSend()}
                        disabled={!input.trim() && !attachedImage}
                        className="liquid-glass-button w-9 h-9 flex items-center justify-center text-sm font-bold disabled:opacity-40"
                        aria-label="Send"
                      >
                        ↑
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dockable Chat History Drawer */}
      <ChatHistoryDrawer
        isOpen={showHistoryDrawer}
        onClose={() => setShowHistoryDrawer(false)}
        onSelectPrompt={(prompt) => {
          handleSend(prompt);
        }}
        onNewChat={() => setMessages([])}
      />
    </div>
  );
}

// Wrap in Suspense so useSearchParams() doesn't crash the page on static render
// (required by Next.js 13+ when useSearchParams is used in a page component)
export default function LandingDashboardPage() {
  return (
    <Suspense fallback={<div style={{ background: 'var(--dp-color-ground)', minHeight: '100vh' }} />}>
      <LandingDashboardPageInner />
    </Suspense>
  );
}
