'use client';

import { useState, useRef, useEffect } from 'react';
import { chatApi } from '@/api/chat';
import { Message } from '@/types';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { ChatControls } from '@/components/chat/ChatControls';
import { ChatInput } from '@/components/chat/ChatInput';
import 'katex/dist/katex.min.css';

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `வணக்கம்! I'm **PhysicsAI** — your Tamil Nadu State Board Physics tutor 🔬\n\nI can help you with Class 9–12 Physics:\n- 📖 **Learn** concepts from your textbook\n- 🧮 **Formulas** for any chapter\n- 🔢 **Numerical** problem solving\n- 📝 **Revision** summaries\n- ❓ **Quiz** practice\n- 🔬 **Lab** experiments\n\nSelect your class and mode below, then ask your question!`,
    }
  ]);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState('learn');
  const [studentClass, setStudentClass] = useState<number | null>(null);
  const [language, setLanguage] = useState('english');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMsg: Message = { role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const data = await chatApi.sendMessage({ message: input, mode, student_class: studentClass, language });
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: data.answer,
        sources: data.sources,
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⚠️ Could not connect to the AI engine. Please ensure the backend is running.',
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-80px)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-t-xl p-4 text-white">
        <h1 className="text-xl font-bold">⚡ PhysicsAI Tutor</h1>
        <p className="text-indigo-200 text-sm">Tamil Nadu State Board Physics — Class 9 to 12</p>
      </div>

      <ChatControls 
        studentClass={studentClass} setStudentClass={setStudentClass}
        language={language} setLanguage={setLanguage}
        mode={mode} setMode={setMode}
      />

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
        {messages.map((msg, i) => (
          <ChatMessage key={i} message={msg} />
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm mr-2">⚡</div>
            <div className="bg-white border border-gray-100 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay:'0ms'}}/>
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay:'150ms'}}/>
                <span className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{animationDelay:'300ms'}}/>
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
