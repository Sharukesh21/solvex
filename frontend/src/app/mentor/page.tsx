"use client";

import { useState } from "react";
import { chatApi } from "@/api/chat";
import { Bot, User } from "lucide-react";

export default function MentorPage() {
  const [message, setMessage] = useState("");
  const [chatHistory, setChatHistory] = useState<{role: string, content: string}[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSend() {
    if (!message.trim()) return;
    
    const newHistory = [...chatHistory, { role: "user", content: message }];
    setChatHistory(newHistory);
    setMessage("");
    setIsLoading(true);

    try {
      const data = await chatApi.askMentor(message) as { answer: string };
      setChatHistory([...newHistory, { role: "mentor", content: data.answer }]);
    } catch (error) {
      setChatHistory([...newHistory, { role: "mentor", content: "Sorry, the AI Mentor service is currently unreachable." }]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div
      className="p-6 md:p-8 max-w-4xl mx-auto min-h-screen flex flex-col space-y-6"
      style={{ background: 'var(--dp-color-ground)' }}
    >
      {/* Header Cushion */}
      <div
        className="clay-cushion-accent p-6 flex items-center justify-between"
        style={{ borderRadius: 'var(--dp-radius-tray)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl"
            style={{
              background: 'var(--dp-color-surface)',
              boxShadow: 'inset 2px 2px 4px rgba(255,255,255,0.8), inset -2px -2px 4px rgba(56,49,57,0.1)',
            }}
          >
            🦉
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--dp-color-ink)' }}>
              AI Study Mentor
            </h1>
            <p className="text-xs" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              Socratic learning assistant for concepts, formulas, and proofs
            </p>
          </div>
        </div>
      </div>
      
      {/* Chat Tray */}
      <div
        className="clay-tray flex-1 flex flex-col overflow-hidden"
        style={{ borderRadius: 'var(--dp-radius-tray)', minHeight: '60vh' }}
      >
        {/* Tray Header */}
        <div
          className="p-4 px-6 flex items-center gap-2"
          style={{ borderBottom: '2px solid rgba(56,49,57,0.06)' }}
        >
          <Bot className="h-5 w-5" style={{ color: 'var(--dp-color-ink)' }} />
          <span className="font-extrabold text-sm" style={{ color: 'var(--dp-color-ink)' }}>
            EV Tutor
          </span>
        </div>
        
        {/* Messages Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center" style={{ color: 'var(--dp-color-ink-secondary)' }}>
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center text-3xl mb-4"
                style={{
                  background: 'var(--dp-color-surface-warm)',
                  boxShadow: 'inset 2px 2px 5px rgba(255,255,255,0.8), inset -2px -2px 5px rgba(56,49,57,0.1)',
                }}
              >
                ✨
              </div>
              <p className="font-bold text-sm" style={{ color: 'var(--dp-color-ink)' }}>
                Ask a question to start your Socratic learning session.
              </p>
              <p className="text-xs mt-1" style={{ color: 'var(--dp-color-ink-secondary)' }}>
                Ask about Newton&apos;s laws, Optics, Electromagnetism, or step-by-step numerical derivations.
              </p>
            </div>
          ) : (
            chatHistory.map((chat, idx) => (
              <div key={idx} className={`flex gap-3 ${chat.role === "user" ? "justify-end" : "justify-start"}`}>
                {chat.role === "mentor" && (
                  <div
                    className="h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--dp-color-accent)',
                      boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.8), inset -1px -1px 2px rgba(56,49,57,0.1)',
                    }}
                  >
                    <Bot className="h-4 w-4" style={{ color: 'var(--dp-color-ink)' }} />
                  </div>
                )}
                <div
                  className="p-4 max-w-[80%] text-sm font-medium leading-relaxed"
                  style={{
                    borderRadius: chat.role === "user" ? '24px 24px 6px 24px' : '24px 24px 24px 6px',
                    background: chat.role === "user" ? 'var(--dp-color-accent)' : 'var(--dp-color-surface)',
                    color: 'var(--dp-color-ink)',
                    boxShadow: '0 6px 18px -3px rgba(56,49,57,0.12), inset 2px 2px 5px rgba(255,255,255,0.7), inset -2px -2px 5px rgba(56,49,57,0.08)',
                  }}
                >
                  {chat.content}
                </div>
                {chat.role === "user" && (
                  <div
                    className="h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      background: 'var(--dp-color-surface-support)',
                      boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.8), inset -1px -1px 2px rgba(56,49,57,0.1)',
                    }}
                  >
                    <User className="h-4 w-4" style={{ color: 'var(--dp-color-ink)' }} />
                  </div>
                )}
              </div>
            ))
          )}
          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div
                className="h-8 w-8 rounded-full flex items-center justify-center shrink-0"
                style={{
                  background: 'var(--dp-color-accent)',
                  boxShadow: 'inset 1px 1px 2px rgba(255,255,255,0.8), inset -1px -1px 2px rgba(56,49,57,0.1)',
                }}
              >
                <Bot className="h-4 w-4" style={{ color: 'var(--dp-color-ink)' }} />
              </div>
              <div
                className="p-4 rounded-2xl flex space-x-2 items-center"
                style={{
                  background: 'var(--dp-color-surface)',
                  boxShadow: '0 4px 12px -2px rgba(56,49,57,0.08), inset 2px 2px 4px rgba(255,255,255,0.8)',
                }}
              >
                <div className="w-2.5 h-2.5 rounded-full animate-bounce" style={{ background: 'var(--dp-color-accent)' }} />
                <div className="w-2.5 h-2.5 rounded-full animate-bounce" style={{ background: 'var(--dp-color-surface-support)', animationDelay: "0.2s" }} />
                <div className="w-2.5 h-2.5 rounded-full animate-bounce" style={{ background: 'var(--dp-color-surface-warm)', animationDelay: "0.4s" }} />
              </div>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <div
          className="p-4 px-6"
          style={{ borderTop: '2px solid rgba(56,49,57,0.06)' }}
        >
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }} 
            className="flex w-full gap-3"
          >
            <input 
              className="clay-input flex-1"
              placeholder="E.g., Can you explain Faraday's Law?"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !message.trim()}
              className="clay-btn px-6 py-2.5 text-xs font-bold disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
