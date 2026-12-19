'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { featuresApi } from '@/api/features';

interface Player {
  user_id: string;
  username: string;
  score: number;
}

interface Question {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  time_limit: number;
}

function generateGuestId(): string {
  return `guest_${Math.random().toString(36).substring(7)}`;
}

function generateRoomCode(): string {
  return `BTL-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function BattlePage() {
  const user = useAuthStore((state) => state.user);
  const [gameState, setGameState] = useState<'IDLE' | 'SEARCHING' | 'WAITING_ROOM' | 'BATTLE' | 'FINISHED'>('IDLE');
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [bookmarkedQs, setBookmarkedQs] = useState<Set<string>>(new Set());
  const [bookmarking, setBookmarking] = useState(false);

  // Custom room states
  const [customRoomInput, setCustomRoomInput] = useState('');
  const [createdRoomCode, setCreatedRoomCode] = useState('');
  const [copied, setCopied] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const connectBattle = (roomCode?: string) => {
    if (socketRef.current) socketRef.current.close();

    const rawUrl = process.env.NEXT_PUBLIC_API_URL || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? 'https://ev-chatbot-backend.onrender.com' : 'http://localhost:8000');
    const wsUrl = rawUrl.replace(/^http/, 'ws') + `/api/battle/ws/${user?.id || generateGuestId()}`;

    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({
        username: user?.full_name || user?.username || 'Challenger',
        student_class: user?.student_class || 10,
        room_code: roomCode || '',
      }));
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.type === 'ROOM_CREATED') {
          setCreatedRoomCode(data.room_code);
          setGameState('WAITING_ROOM');
        } else if (data.type === 'QUEUE_WAITING') {
          setGameState('SEARCHING');
        } else if (data.type === 'MATCH_FOUND') {
          setPlayers(data.players);
          setGameState('BATTLE');
        } else if (data.type === 'QUESTION_START') {
          setCurrentQuestion(data.question);
          setQuestionIndex(data.question_index);
          setTimeLeft(data.question.time_limit || 15);
          setSelectedOption(null);
          setFeedback(null);
        } else if (data.type === 'SCORE_UPDATE') {
          setPlayers(data.scores);
          setFeedback(`${data.last_responder} answered ${data.was_correct ? 'Correctly! (+100 XP)' : 'Incorrectly'}`);
        } else if (data.type === 'BATTLE_END') {
          setGameState('FINISHED');
          if (data.final_scores) setPlayers(data.final_scores);
        }
      } catch (err) {
        console.error('Battle WS message error:', err);
      }
    };

    ws.onclose = () => {
      if (gameState === 'SEARCHING' || gameState === 'WAITING_ROOM') {
        setGameState('IDLE');
      }
    };
  };

  const handleCreateCustomRoom = () => {
    const code = generateRoomCode();
    setCreatedRoomCode(code);
    connectBattle(code);
  };

  const handleJoinCustomRoom = () => {
    if (!customRoomInput.trim()) return;
    connectBattle(customRoomInput.trim().toUpperCase());
  };

  const handleQuickMatch = () => {
    setGameState('SEARCHING');
    connectBattle();
  };

  const copyCode = () => {
    if (navigator.clipboard && createdRoomCode) {
      navigator.clipboard.writeText(createdRoomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  useEffect(() => {
    if (gameState === 'BATTLE' && timeLeft > 0) {
      timerRef.current = setTimeout(() => {
        setTimeLeft((prev) => {
          const next = prev - 1;
          if (next === 0) {
            setFeedback('Time Up! Waiting for next question...');
          }
          return next;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [timeLeft, gameState]);

  const handleSelectOption = (idx: number) => {
    if (selectedOption !== null || !socketRef.current) return;
    setSelectedOption(idx);

    socketRef.current.send(JSON.stringify({
      type: 'SUBMIT_ANSWER',
      question_index: questionIndex,
      chosen_index: idx,
      time_left: timeLeft,
    }));
  };

  const handleBookmarkQuestion = async () => {
    if (!currentQuestion || bookmarking) return;
    if (bookmarkedQs.has(currentQuestion.id)) return;
    try {
      setBookmarking(true);
      await featuresApi.createBookmark({
        question_id: currentQuestion.id,
        question_text: currentQuestion.question,
        explanation: `Correct answer: ${currentQuestion.options[currentQuestion.correct_index]}`,
        chapter: 'Physics Battle',
        difficulty: 'medium',
      });
      setBookmarkedQs(prev => new Set(prev).add(currentQuestion.id));
    } catch (err) {
      console.error('Bookmark failed:', err);
    } finally {
      setBookmarking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Header */}
      <div
        className="p-6 text-center"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <h1 className="text-2xl font-black tracking-tight" style={{ color: 'var(--dp-color-ink)' }}>
          ⚔️ 1v1 Live Physics Quiz Battle
        </h1>
        <p className="text-xs mt-1" style={{ color: 'var(--dp-color-ink-secondary)' }}>
          Create your own custom duel room or jump into quick real-time matchmaking.
        </p>
      </div>

      {gameState === 'IDLE' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Box 1: Custom Room Arena */}
          <div
            className="p-8 text-center space-y-5 flex flex-col justify-between"
            style={{
              background: 'var(--dp-color-surface)',
              borderRadius: 'var(--dp-radius-tray)',
              boxShadow: '0 10px 30px -5px rgba(56,49,57,0.12)',
            }}
          >
            <div className="space-y-3">
              <div className="w-16 h-16 mx-auto rounded-3xl flex items-center justify-center text-3xl bg-[var(--dp-color-surface-warm)] shadow-inner">
                🔑
              </div>
              <h2 className="text-lg font-black text-[var(--dp-color-ink)]">
                Play With a Friend (Custom Room)
              </h2>
              <p className="text-xs text-[var(--dp-color-ink-secondary)] leading-relaxed">
                Create a private arena room with a unique room code, or join a room created by a classmate!
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <button
                onClick={handleCreateCustomRoom}
                className="w-full clay-btn py-3 text-xs font-black bg-pink-500 text-white rounded-xl shadow hover:bg-pink-600 transition"
              >
                + Create Custom Room 🎲
              </button>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Enter Room Code (e.g. BTL-1024)"
                  value={customRoomInput}
                  onChange={(e) => setCustomRoomInput(e.target.value.toUpperCase())}
                  className="clay-input flex-1 text-xs py-2.5 px-3 uppercase text-center font-mono font-bold"
                />
                <button
                  onClick={handleJoinCustomRoom}
                  disabled={!customRoomInput.trim()}
                  className="px-4 py-2.5 text-xs font-black bg-stone-900 text-white rounded-xl disabled:opacity-50 hover:bg-black transition shadow"
                >
                  Join ⚔️
                </button>
              </div>
            </div>
          </div>

          {/* Box 2: Random Matchmaking */}
          <div
            className="p-8 text-center space-y-5 flex flex-col justify-between"
            style={{
              background: 'var(--dp-color-surface)',
              borderRadius: 'var(--dp-radius-tray)',
              boxShadow: '0 10px 30px -5px rgba(56,49,57,0.12)',
            }}
          >
            <div className="space-y-3">
              <div className="w-16 h-16 mx-auto rounded-3xl flex items-center justify-center text-3xl bg-[var(--dp-color-surface-cool)] shadow-inner">
                ⚡
              </div>
              <h2 className="text-lg font-black text-[var(--dp-color-ink)]">
                Quick Random Matchmaking
              </h2>
              <p className="text-xs text-[var(--dp-color-ink-secondary)] leading-relaxed">
                Test your physics reflexes immediately against any active peer in Tamil Nadu State Board.
              </p>
            </div>

            <button
              onClick={handleQuickMatch}
              className="w-full clay-btn py-3 text-xs font-black bg-blue-500 text-white rounded-xl shadow hover:bg-blue-600 transition"
            >
              Find Live Opponent 🥊
            </button>
          </div>
        </div>
      )}

      {/* WAITING FOR OPPONENT IN CUSTOM ROOM */}
      {gameState === 'WAITING_ROOM' && (
        <div
          className="p-10 text-center space-y-6"
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-tray)',
            boxShadow: '0 10px 30px -5px rgba(56,49,57,0.12)',
          }}
        >
          <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin mx-auto border-pink-500" />
          <div>
            <h2 className="text-lg font-black text-[var(--dp-color-ink)]">
              Custom Arena Room Created!
            </h2>
            <p className="text-xs text-stone-600 mt-1">
              Share this room code with your friend. The duel will start automatically once they join.
            </p>
          </div>

          <div className="inline-flex items-center gap-3 p-3 px-6 rounded-2xl bg-stone-100 border border-stone-300 shadow-inner">
            <span className="font-mono text-2xl font-black text-pink-700 tracking-wider">
              {createdRoomCode}
            </span>
            <button
              onClick={copyCode}
              className="text-xs font-bold px-3 py-1.5 rounded-xl bg-white border border-stone-300 shadow hover:bg-stone-50"
            >
              {copied ? '✓ Copied' : '📋 Copy Code'}
            </button>
          </div>

          <div>
            <button
              onClick={() => {
                socketRef.current?.close();
                setGameState('IDLE');
              }}
              className="text-xs text-red-500 hover:underline font-bold"
            >
              Leave Room
            </button>
          </div>
        </div>
      )}

      {gameState === 'SEARCHING' && (
        <div
          className="p-12 text-center space-y-5"
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-tray)',
          }}
        >
          <div className="w-12 h-12 border-4 border-dashed rounded-full animate-spin mx-auto border-[var(--dp-color-ink)]" />
          <h2 className="text-sm font-bold text-[var(--dp-color-ink)]">
            Searching for active Tamil Nadu Physics challengers...
          </h2>
          <button
            onClick={() => {
              socketRef.current?.close();
              setGameState('IDLE');
            }}
            className="text-xs text-red-500 hover:underline font-bold"
          >
            Cancel Matchmaking
          </button>
        </div>
      )}

      {gameState === 'BATTLE' && (
        <div className="space-y-6">
          {/* Players scoreboard bar */}
          <div className="grid grid-cols-2 gap-4">
            {players.map((p, idx) => (
              <div
                key={idx}
                className="p-4 flex items-center justify-between"
                style={{
                  background: 'var(--dp-color-surface)',
                  borderRadius: '18px',
                  boxShadow: '0 4px 12px -3px rgba(56,49,57,0.10)',
                }}
              >
                <div>
                  <span className="text-xs font-bold block text-[var(--dp-color-ink)]">{p.username}</span>
                  <span className="text-[10px] text-[var(--dp-color-ink-secondary)]">Competitor</span>
                </div>
                <div className="text-xl font-black font-mono text-[var(--dp-color-ink)]">
                  {p.score} <span className="text-xs">PTS</span>
                </div>
              </div>
            ))}
          </div>

          {/* Question card */}
          {currentQuestion && (
            <div
              className="p-6 space-y-6"
              style={{
                background: 'var(--dp-color-surface)',
                borderRadius: 'var(--dp-radius-tray)',
                boxShadow: '0 8px 24px -5px rgba(56,49,57,0.12)',
              }}
            >
              <div className="flex justify-between items-center pb-3 border-b border-[rgba(56,49,57,0.1)]">
                <span className="text-xs font-bold text-[var(--dp-color-ink-secondary)]">
                  Question {questionIndex + 1} of 5
                </span>
                <span
                  className="px-3 py-1 rounded-full text-xs font-mono font-bold"
                  style={{
                    background: timeLeft <= 5 ? 'var(--dp-color-surface-warm)' : 'var(--dp-color-surface-cool)',
                    color: 'var(--dp-color-ink)',
                  }}
                >
                  ⏱️ {timeLeft}s remaining
                </span>
              </div>

              <h3 className="text-base font-bold text-[var(--dp-color-ink)] leading-snug">
                {currentQuestion.question}
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, oIdx) => {
                  let btnBg = 'var(--dp-color-surface-cool)';
                  if (selectedOption === oIdx) {
                    btnBg = (oIdx === currentQuestion.correct_index)
                      ? 'rgba(74, 222, 128, 0.4)'
                      : 'rgba(248, 113, 113, 0.4)';
                  }
                  return (
                    <button
                      key={oIdx}
                      disabled={selectedOption !== null}
                      onClick={() => handleSelectOption(oIdx)}
                      className="p-4 text-left rounded-xl text-xs font-medium transition-all hover:scale-[1.01]"
                      style={{
                        background: btnBg,
                        border: '1px solid rgba(56,49,57,0.1)',
                        color: 'var(--dp-color-ink)',
                      }}
                    >
                      <span className="font-bold mr-2">{String.fromCharCode(65 + oIdx)}.</span> {opt}
                    </button>
                  );
                })}
              </div>

              {feedback && (
                <div className="p-3 text-center text-xs font-bold rounded-xl bg-[var(--dp-color-surface-warm)] text-[var(--dp-color-ink)] animate-pulse">
                  {feedback}
                </div>
              )}

              {/* Bookmark button — visible once an answer is selected */}
              {selectedOption !== null && currentQuestion && (
                <div className="flex justify-end">
                  <button
                    onClick={handleBookmarkQuestion}
                    disabled={bookmarking || bookmarkedQs.has(currentQuestion.id)}
                    className="text-xs px-3 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition-all"
                    style={{
                      background: bookmarkedQs.has(currentQuestion.id)
                        ? 'var(--dp-color-surface-support)'
                        : 'var(--dp-color-accent)',
                      color: 'var(--dp-color-ink)',
                      opacity: bookmarking ? 0.6 : 1,
                    }}
                  >
                    {bookmarkedQs.has(currentQuestion.id) ? '✅ Saved to Notes' : bookmarking ? 'Saving…' : '🔖 Save Question'}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* FINISHED SCREEN */}
      {gameState === 'FINISHED' && (
        <div
          className="p-10 text-center space-y-6"
          style={{
            background: 'var(--dp-color-surface)',
            borderRadius: 'var(--dp-radius-tray)',
            boxShadow: '0 10px 30px -5px rgba(56,49,57,0.12)',
          }}
        >
          <div className="w-20 h-20 mx-auto rounded-3xl flex items-center justify-center text-4xl bg-amber-100 shadow-inner">
            🏆
          </div>
          <h2 className="text-2xl font-black text-[var(--dp-color-ink)]">
            Battle Completed!
          </h2>

          <div className="max-w-md mx-auto grid grid-cols-2 gap-4">
            {players.map((p, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-stone-50 border border-stone-200">
                <span className="font-bold text-xs block text-stone-700">{p.username}</span>
                <span className="text-2xl font-black font-mono text-pink-600">{p.score} PTS</span>
              </div>
            ))}
          </div>

          <button
            onClick={() => setGameState('IDLE')}
            className="clay-btn px-6 py-2.5 text-xs font-bold bg-pink-500 text-white rounded-xl"
          >
            Return to Arena Hub
          </button>
        </div>
      )}
    </div>
  );
}
