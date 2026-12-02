'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';

interface SyllabusQuestion {
  id: string;
  question: string;
  options: string[];
  correct_index: number;
  chapter: string;
}

interface RosterMember {
  id: string;
  name: string;
}

interface StudentResult {
  name: string;
  option: number;
  correct: boolean;
}

export default function ClassroomPage() {
  const { user } = useAuthStore();
  const role = user?.role || 'student';
  const isTeacherRole = role === 'teacher' || role === 'admin';

  // Room state
  const [activeTab] = useState<'student' | 'teacher'>(isTeacherRole ? 'teacher' : 'student');
  const [roomCode, setRoomCode] = useState('TN-101');
  const [joined, setJoined] = useState(false);
  const [connectedCount, setConnectedCount] = useState(0);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [votedUsers, setVotedUsers] = useState<string[]>([]);
  const [studentResults, setStudentResults] = useState<StudentResult[]>([]);

  // Syllabus Question Bank Selector
  const [syllabusList, setSyllabusList] = useState<SyllabusQuestion[]>([]);
  const [showBankModal, setShowBankModal] = useState(false);
  const [selectedClass, setSelectedClass] = useState<number>(user?.student_class || 10);

  // Custom question in bank state
  const [customBankQ, setCustomBankQ] = useState('');
  const [customBankOpts, setCustomBankOpts] = useState(['', '', '', '']);
  const [customBankCorrect, setCustomBankCorrect] = useState(0);

  // Poll state
  const [question, setQuestion] = useState('What happens to the resistance of a semiconductor as temperature increases?');
  const [options, setOptions] = useState([
    'Increases linearly',
    'Decreases exponentially',
    'Remains completely constant',
    'First increases then drops to zero'
  ]);
  const [correctIndex, setCorrectIndex] = useState(1);
  const [explanation, setExplanation] = useState('In semiconductors, rising temperature excites electrons across the band gap into the conduction band, causing resistance to drop exponentially.');
  const [timer, setTimer] = useState(45);
  const [remainingTime, setRemainingTime] = useState(45);
  const [pollActive, setPollActive] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [voteCounts, setVoteCounts] = useState([0, 0, 0, 0]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hasVoted, setHasVoted] = useState(false);

  const socketRef = useRef<WebSocket | null>(null);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Load syllabus questions for teacher bank
  useEffect(() => {
    if (isTeacherRole) {
      const BACKEND = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
      fetch(`${BACKEND}/api/classroom/syllabus-questions?student_class=${selectedClass}&limit=8`)
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) setSyllabusList(data);
        })
        .catch((err) => console.error('Error loading syllabus questions:', err));
    }
  }, [isTeacherRole, selectedClass]);

  const connectWebSocket = (room: string, isHost: boolean) => {
    if (socketRef.current) {
      socketRef.current.close();
    }

    const rawUrl = process.env.NEXT_PUBLIC_API_URL || (typeof window !== 'undefined' && window.location.hostname !== 'localhost' ? 'https://ev-chatbot-backend.onrender.com' : 'http://localhost:8000');
    const wsUrl = rawUrl.replace(/^http/, 'ws') + `/api/classroom/ws/${room}/${user?.id || 'guest_' + Math.random().toString(36).substring(7)}`;
    const ws = new WebSocket(wsUrl);
    socketRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({
        role: isHost ? 'teacher' : 'student',
        name: user?.full_name || (isHost ? 'Teacher Host' : 'Student Scholar')
      }));
      setJoined(true);
    };

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'LIVE_VOTE_UPDATE') {
          setVoteCounts(data.vote_counts);
          if (data.enrolled_count !== undefined) setConnectedCount(data.enrolled_count);
          if (data.voted_users) setVotedUsers(data.voted_users);
        } else if (data.type === 'ROSTER_UPDATE') {
          if (data.connected_count !== undefined) setConnectedCount(data.connected_count);
          if (data.roster) setRoster(data.roster);
        } else if (data.type === 'ROOM_STATE') {
          if (data.connected_count !== undefined) setConnectedCount(data.connected_count);
          if (data.roster) setRoster(data.roster);
          if (data.active_poll) {
            setQuestion(data.active_poll.question);
            setOptions(data.active_poll.options);
            setCorrectIndex(data.active_poll.correct_index);
            if (data.active_poll.explanation) setExplanation(data.active_poll.explanation);
            setPollActive(true);
          }
        } else if (data.type === 'POLL_STARTED') {
          setQuestion(data.poll.question);
          setOptions(data.poll.options);
          setCorrectIndex(data.poll.correct_index);
          if (data.poll.explanation) setExplanation(data.poll.explanation);
          setVoteCounts(new Array(data.poll.options.length).fill(0));
          setSelectedOption(null);
          setHasVoted(false);
          setRevealed(false);
          setPollActive(true);
          setStudentResults([]);
          setRemainingTime(data.poll.timer_seconds || 45);

          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          timerIntervalRef.current = setInterval(() => {
            setRemainingTime((prev) => {
              if (prev <= 1) {
                if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);
        } else if (data.type === 'POLL_RESULTS_REVEALED') {
          setRevealed(true);
          setPollActive(false);
          if (data.vote_counts) setVoteCounts(data.vote_counts);
          if (data.correct_index !== undefined) setCorrectIndex(data.correct_index);
          if (data.explanation) setExplanation(data.explanation);
          if (data.student_results) setStudentResults(data.student_results);
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
        }
      } catch (err) {
        console.error('Classroom message parse error:', err);
      }
    };

    ws.onclose = () => {
      setJoined(false);
    };
  };

  useEffect(() => {
    connectWebSocket(roomCode, activeTab === 'teacher');
    return () => {
      if (socketRef.current) socketRef.current.close();
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [roomCode, activeTab]);

  const submitStudentVote = (idx: number) => {
    if (hasVoted || !pollActive || !socketRef.current) return;
    setSelectedOption(idx);
    setHasVoted(true);
    socketRef.current.send(JSON.stringify({
      type: 'SUBMIT_VOTE',
      option_index: idx
    }));
  };

  const startTeacherPoll = () => {
    if (!socketRef.current) return;
    // FIX P1-2B: Start timer IMMEDIATELY on teacher side — don't wait for WS echo
    setRemainingTime(timer);
    setPollActive(true);
    setRevealed(false);
    setVoteCounts(new Array(options.length).fill(0));
    setVotedUsers([]);
    setStudentResults([]);

    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    timerIntervalRef.current = setInterval(() => {
      setRemainingTime((prev) => {
        if (prev <= 1) {
          if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    socketRef.current.send(JSON.stringify({
      type: 'START_POLL',
      question,
      options,
      correct_index: correctIndex,
      explanation,
      timer
    }));
  };

  const revealTeacherResults = () => {
    if (!socketRef.current) return;
    setRevealed(true);
    setPollActive(false);
    socketRef.current.send(JSON.stringify({
      type: 'REVEAL_POLL'
    }));
  };

  const pickSyllabusQuestion = (sq: SyllabusQuestion) => {
    setQuestion(sq.question);
    setOptions(sq.options);
    setCorrectIndex(sq.correct_index);
    setExplanation(`Official TN State Board Curriculum: ${sq.chapter}. The correct concept is ${sq.options[sq.correct_index]}.`);
    setShowBankModal(false);
  };

  const totalVotes = voteCounts.reduce((a, b) => a + b, 0);

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-6" style={{ fontFamily: 'var(--dp-typography-face)' }}>
      {/* Top Header Card */}
      <div
        className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
        style={{
          background: 'var(--dp-color-accent)',
          borderRadius: 'var(--dp-radius-tray)',
          boxShadow: '0 8px 24px -6px rgba(56,49,57,0.18)',
        }}
      >
        <div>
          <h1 className="text-2xl font-black text-[var(--dp-color-ink)] flex items-center gap-2">
            🏫 Live Interactive Classroom &amp; Clicker
          </h1>
          <p className="text-xs text-[var(--dp-color-ink-secondary)] mt-1">
            Status: {joined ? <span className="text-green-800 font-bold">🟢 Connected to Room</span> : <span className="text-red-700">🔴 Disconnected</span>} · Enrolled Students: <strong>{connectedCount}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2 bg-white/40 p-1.5 rounded-2xl">
          {isTeacherRole ? (
            <span className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white shadow text-[var(--dp-color-ink)] flex items-center gap-1.5">
              👩‍🏫 Teacher Smart Board Host
            </span>
          ) : (
            <span className="px-3 py-1.5 text-xs font-bold rounded-xl bg-white shadow text-[var(--dp-color-ink)] flex items-center gap-1.5">
              🎓 Student Clicker Mode
            </span>
          )}
        </div>
      </div>

      {/* Room Connection Bar */}
      <div className="p-4 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] flex flex-wrap items-center justify-between gap-3 shadow-sm">
        {isTeacherRole ? (
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-[var(--dp-color-ink-secondary)]">Your Class Room Code:</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="e.g. TN-101"
              className="font-mono text-sm uppercase px-3 py-1.5 rounded-xl border border-stone-300 bg-white shadow-inner font-bold text-center w-28"
            />
            <button
              onClick={() => connectWebSocket(roomCode, true)}
              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-[var(--dp-color-surface-cool)] text-[var(--dp-color-ink)] shadow-sm hover:opacity-90"
            >
              Update Room Code
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <label className="text-xs font-bold text-[var(--dp-color-ink-secondary)]">Enter Teacher&apos;s Room Code:</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="e.g. TN-101"
              className="font-mono text-sm uppercase px-3 py-1.5 rounded-xl border border-stone-300 bg-white shadow-inner font-bold text-center w-28"
            />
            <button
              onClick={() => connectWebSocket(roomCode, false)}
              className="px-4 py-1.5 text-xs font-bold rounded-xl bg-stone-900 text-white shadow-sm hover:bg-black"
            >
              Connect to Class 🏫
            </button>
          </div>
        )}

        {!isTeacherRole && (
          <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
            {hasVoted ? '✓ Answer locked. Waiting for teacher reveal.' : pollActive ? `⏱ ${remainingTime}s remaining to submit` : 'Waiting for teacher to broadcast next question...'}
          </div>
        )}

        {isTeacherRole && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBankModal(true)}
              className="text-xs font-bold px-3 py-2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-xl hover:bg-indigo-100"
            >
              📚 Syllabus Bank
            </button>
            {!pollActive ? (
              <button onClick={startTeacherPoll} className="clay-btn text-xs font-bold px-4 py-2 bg-green-600 text-white rounded-xl shadow">
                Launch Question to Students 🚀
              </button>
            ) : (
              <button onClick={revealTeacherResults} className="clay-btn text-xs font-bold px-4 py-2 bg-blue-600 text-white rounded-xl shadow">
                Reveal Answer &amp; Explanations 📊
              </button>
            )}
          </div>
        )}
      </div>

      {/* STUDENT VIEW */}
      {activeTab === 'student' && (
        <div className="p-8 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-md space-y-6">
          <div className="flex justify-between items-center border-b pb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--dp-color-ink-secondary)]">
              Live Private Class Question
            </span>
            <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[var(--dp-color-surface-cool)] font-bold">
              Timer: {remainingTime}s
            </span>
          </div>

          <h2 className="text-xl font-black text-[var(--dp-color-ink)] leading-relaxed">
            {question}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {options.map((opt, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrect = idx === correctIndex && revealed;
              const isWrong = revealed && isSelected && idx !== correctIndex;

              return (
                <button
                  key={idx}
                  onClick={() => submitStudentVote(idx)}
                  disabled={hasVoted || !pollActive}
                  className={`p-4 rounded-2xl text-left font-semibold text-sm transition-all border flex items-center justify-between ${
                    isCorrect
                      ? 'bg-green-100 border-green-500 text-green-900 shadow-md ring-2 ring-green-500'
                      : isWrong
                      ? 'bg-red-100 border-red-500 text-red-900 shadow-md'
                      : isSelected
                      ? 'bg-[var(--dp-color-accent)] border-stone-400 text-stone-900 ring-2 ring-stone-400'
                      : 'bg-white border-stone-200 hover:bg-stone-50 text-[var(--dp-color-ink)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-xl bg-stone-100 flex items-center justify-center font-bold text-xs">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </div>
                  {isCorrect && <span className="text-base font-bold">✅ Correct</span>}
                  {isWrong && <span className="text-base font-bold">❌ Incorrect</span>}
                  {isSelected && !revealed && <span className="text-xs bg-white/70 px-2 py-0.5 rounded-md font-bold">Your Vote</span>}
                </button>
              );
            })}
          </div>

          {revealed && (
            <div className="mt-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 text-xs space-y-2">
              <strong className="block text-sm">💡 Concept Synthesis &amp; Explanation:</strong>
              <p>{explanation}</p>
            </div>
          )}
        </div>
      )}

      {/* TEACHER HOST VIEW */}
      {activeTab === 'teacher' && (
        <div className="space-y-6">
          {/* Live Roster Pill */}
          <div className="p-4 rounded-2xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-sm">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--dp-color-ink-secondary)] mb-2 flex justify-between">
              <span>Active Classroom Attendance Roster ({roster.length})</span>
              <span>{votedUsers.length} Answered</span>
            </h4>
            <div className="flex flex-wrap gap-2">
              {roster.length === 0 ? (
                <span className="text-xs text-stone-400 italic">No students joined yet. Share room code {roomCode}!</span>
              ) : (
                roster.map((s) => {
                  const hasAnswered = votedUsers.includes(s.id);
                  return (
                    <span
                      key={s.id}
                      className={`text-xs px-2.5 py-1 rounded-xl border flex items-center gap-1.5 font-medium ${
                        hasAnswered
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300 font-bold'
                          : 'bg-stone-50 text-stone-700 border-stone-200'
                      }`}
                    >
                      <span className={`w-2 h-2 rounded-full ${hasAnswered ? 'bg-emerald-500' : 'bg-stone-300'}`} />
                      {s.name}
                    </span>
                  );
                })
              )}
            </div>
          </div>

          {/* Question Editor */}
          <div className="p-6 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-md space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider">
                Create / Customize Smart Board Question
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-stone-500">Timer:</span>
                <select
                  value={timer}
                  onChange={(e) => setTimer(Number(e.target.value))}
                  className="clay-input text-xs py-1 px-2 font-bold"
                >
                  <option value={15}>15s</option>
                  <option value={30}>30s</option>
                  <option value={45}>45s</option>
                  <option value={60}>60s</option>
                </select>
              </div>
            </div>

            <textarea
              rows={2}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="clay-input w-full text-xs font-semibold p-3"
              placeholder="Enter physics question..."
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {options.map((opt, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct_idx"
                    checked={correctIndex === idx}
                    onChange={() => setCorrectIndex(idx)}
                    title="Mark as correct answer"
                  />
                  <span className="text-xs font-bold w-6">{String.fromCharCode(65 + idx)}.</span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => {
                      const newOpts = [...options];
                      newOpts[idx] = e.target.value;
                      setOptions(newOpts);
                    }}
                    className="clay-input flex-1 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="pt-2">
              <label className="text-xs font-bold text-stone-600 block mb-1">Concept Synthesis / Explanation for Students:</label>
              <input
                type="text"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="clay-input w-full text-xs"
                placeholder="Explanatory rationale revealed to students when poll ends..."
              />
            </div>
          </div>

          {/* Smart Board Live Histogram & Response Roster */}
          <div className="p-6 rounded-3xl bg-[var(--dp-color-surface)] border border-[rgba(56,49,57,0.1)] shadow-md space-y-4">
            <h3 className="text-sm font-extrabold text-[var(--dp-color-ink)] uppercase tracking-wider flex justify-between">
              <span>Live Smart Board Histogram</span>
              <span className="font-mono text-xs font-bold">{totalVotes} Total Submissions</span>
            </h3>

            <div className="space-y-4 pt-2">
              {options.map((opt, idx) => {
                const count = voteCounts[idx] || 0;
                const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                const isCorrect = idx === correctIndex && revealed;

                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className={isCorrect ? 'text-green-700 font-bold' : 'text-[var(--dp-color-ink)]'}>
                        <strong className="mr-2">{String.fromCharCode(65 + idx)}.</strong> {opt} {isCorrect && '✅ (Correct Answer)'}
                      </span>
                      <span className="font-mono text-[var(--dp-color-ink-secondary)]">
                        {count} votes ({pct}%)
                      </span>
                    </div>
                    <div className="h-6 w-full rounded-xl bg-[var(--dp-color-surface-cool)] overflow-hidden flex">
                      <div
                        className={`h-full transition-all duration-500 ${isCorrect ? 'bg-green-500' : 'bg-[var(--dp-color-accent)]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {revealed && studentResults.length > 0 && (
              <div className="mt-6 pt-4 border-t border-stone-200">
                <h4 className="text-xs font-bold text-stone-700 mb-2">Student Individual Scores:</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {studentResults.map((sr, sIdx) => (
                    <div
                      key={sIdx}
                      className={`p-2 rounded-xl text-xs flex justify-between items-center ${
                        sr.correct ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
                      }`}
                    >
                      <span className="font-bold">{sr.name}</span>
                      <span>{sr.correct ? '✓ Correct' : '✗ Incorrect'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Syllabus Question Bank Modal */}
      {showBankModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto space-y-4 shadow-2xl border">
            <div className="flex justify-between items-center border-b pb-3">
              <div className="flex items-center gap-3">
                <h3 className="text-base font-black text-stone-800">Tamil Nadu Syllabus Question Bank</h3>
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(Number(e.target.value))}
                  className="clay-input text-xs font-bold py-1 px-2"
                >
                  {[6, 7, 8, 9, 10, 11, 12].map((c) => (
                    <option key={c} value={c}>Class {c}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => setShowBankModal(false)}
                className="w-8 h-8 rounded-full bg-stone-100 font-bold hover:bg-stone-200"
              >
                ✕
              </button>
            </div>

            {/* Faculty Custom Question Addition Section */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <span className="text-xs font-black uppercase tracking-wider text-amber-900 block">
                ✍️ Faculty Custom Smart Board Question
              </span>
              <input
                type="text"
                value={customBankQ}
                onChange={(e) => setCustomBankQ(e.target.value)}
                placeholder="Enter customized classroom question for this session..."
                className="clay-input w-full text-xs font-semibold p-2.5 bg-white"
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {customBankOpts.map((opt, i) => (
                  <div key={i} className="flex items-center gap-1.5">
                    <input
                      type="radio"
                      name="custom_correct"
                      checked={customBankCorrect === i}
                      onChange={() => setCustomBankCorrect(i)}
                      title="Set as correct answer"
                    />
                    <span className="text-xs font-bold w-4 text-stone-600">{String.fromCharCode(65 + i)}.</span>
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const next = [...customBankOpts];
                        next[i] = e.target.value;
                        setCustomBankOpts(next);
                      }}
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                      className="clay-input flex-1 text-xs py-1.5 px-2 bg-white"
                    />
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!customBankQ.trim()) return;
                  const newQ: SyllabusQuestion = {
                    id: `custom_${Date.now()}`,
                    question: customBankQ.trim(),
                    options: customBankOpts.map((o, idx) => o.trim() || `Option ${String.fromCharCode(65 + idx)}`),
                    correct_index: customBankCorrect,
                    chapter: `Faculty Custom (Class ${selectedClass})`
                  };
                  setSyllabusList([newQ, ...syllabusList]);
                  pickSyllabusQuestion(newQ);
                  setCustomBankQ('');
                  setCustomBankOpts(['', '', '', '']);
                }}
                className="clay-btn px-4 py-2 text-xs font-bold bg-amber-500 text-stone-900 shadow-sm"
              >
                + Add & Load Into Smart Board
              </button>
            </div>

            <div className="space-y-3">
              {syllabusList.length === 0 ? (
                <p className="text-xs text-stone-500 py-6 text-center">Loading syllabus questions...</p>
              ) : (
                syllabusList.map((sq) => (
                  <div
                    key={sq.id}
                    onClick={() => pickSyllabusQuestion(sq)}
                    className="p-3.5 rounded-2xl border border-stone-200 hover:border-pink-400 hover:bg-pink-50/40 cursor-pointer transition space-y-1.5"
                  >
                    <div className="flex justify-between text-[11px] font-bold text-pink-700">
                      <span>{sq.chapter}</span>
                      <span>Correct: {String.fromCharCode(65 + sq.correct_index)}</span>
                    </div>
                    <p className="text-xs font-bold text-stone-800">{sq.question}</p>
                    <div className="grid grid-cols-2 gap-1 text-[11px] text-stone-600">
                      {sq.options.map((opt, oIdx) => (
                        <div key={oIdx} className="truncate">
                          <strong>{String.fromCharCode(65 + oIdx)}.</strong> {opt}
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
