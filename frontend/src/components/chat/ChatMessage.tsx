'use client';
import { Message } from '@/types';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { useState } from 'react';

interface ChatMessageProps {
  message: Message;
  onSpeak?: (text: string) => void;
}

export function ChatMessage({ message, onSpeak }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  const handleSpeak = () => {
    if (onSpeak) {
      onSpeak(message.content);
      return;
    }
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const cleanText = message.content.replace(/[*#_`$]/g, '').slice(0, 500);
    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
      {/* AI Avatar */}
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-xs mr-2.5 flex-shrink-0 mt-1 shadow-lg shadow-indigo-950/50">
          ⚡
        </div>
      )}

      {/* Bubble */}
      <div
        className={`relative group max-w-[82%] rounded-2xl px-4 py-3 shadow-md ${
          isUser
            ? 'bg-gradient-to-br from-indigo-600 to-purple-700 text-white rounded-tr-sm'
            : 'liquid-glass text-slate-100 rounded-tl-sm border border-white/10'
        }`}
      >
        {!isUser ? (
          <>
            {/* Markdown content */}
            <div className="prose prose-sm prose-invert max-w-none text-slate-100 leading-relaxed">
              <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
                {message.content}
              </ReactMarkdown>
            </div>

            {/* Source Tag */}
            {message.sources && message.sources.length > 0 && (
              <div className="mt-2.5 pt-2 border-t border-white/10">
                <span className="text-[10px] font-mono text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md">
                  📚 Class {message.sources[0]?.Class} · {message.sources[0]?.['Chapter Name']}
                </span>
              </div>
            )}

            {/* Action Buttons — appear on hover */}
            <div className="absolute top-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                onClick={handleSpeak}
                title="Read aloud"
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-[11px] text-slate-300 hover:text-white transition-colors"
              >
                🔊
              </button>
              <button
                onClick={handleCopy}
                title="Copy answer"
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/20 flex items-center justify-center text-[11px] text-slate-300 hover:text-white transition-colors"
              >
                {copied ? '✓' : '📋'}
              </button>
            </div>
          </>
        ) : (
          <p className="text-sm leading-relaxed">{message.content}</p>
        )}
      </div>

      {/* User Avatar */}
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-xs ml-2.5 flex-shrink-0 mt-1">
          👤
        </div>
      )}
    </div>
  );
}
