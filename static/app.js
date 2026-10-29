// ── State ────────────────────────────────────────────────────
let chatHistory = [];
let chatId      = uuid();
let chatTitle   = "New Chat";
let isLoading   = false;

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

// ── Toast ─────────────────────────────────────────────────────
function toast(msg, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `<span>${icons[type] || 'ℹ️'}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ── Markdown renderer ─────────────────────────────────────────
function renderMarkdown(text) {
  // Escape HTML first (except inside code blocks)
  const codeBlocks = [];
  text = text.replace(/```([\s\S]*?)```/g, (_, code) => {
    codeBlocks.push(`<pre><code>${escHtml(code.trim())}</code></pre>`);
    return `\x00CODE${codeBlocks.length - 1}\x00`;
  });

  const inlineCodes = [];
  text = text.replace(/`([^`]+)`/g, (_, code) => {
    inlineCodes.push(`<code>${escHtml(code)}</code>`);
    return `\x00INLINE${inlineCodes.length - 1}\x00`;
  });

  // Headings
  text = text.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  text = text.replace(/^## (.+)$/gm,  '<h2>$1</h2>');
  text = text.replace(/^# (.+)$/gm,   '<h1>$1</h1>');

  // Bold / italic
  text = text.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  text = text.replace(/\*\*(.+?)\*\*/g,     '<strong>$1</strong>');
  text = text.replace(/\*(.+?)\*/g,         '<em>$1</em>');

  // Blockquote
  text = text.replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>');

  // HR
  text = text.replace(/^---$/gm, '<hr>');

  // Unordered list
  text = text.replace(/(^[-*] .+\n?)+/gm, match => {
    const items = match.trim().split('\n').map(l => `<li>${l.replace(/^[-*] /, '')}</li>`).join('');
    return `<ul>${items}</ul>`;
  });

  // Ordered list
  text = text.replace(/(^\d+\. .+\n?)+/gm, match => {
    const items = match.trim().split('\n').map(l => `<li>${l.replace(/^\d+\. /, '')}</li>`).join('');
    return `<ol>${items}</ol>`;
  });

  // Paragraphs (double newline)
  text = text.replace(/\n\n+/g, '</p><p>');
  text = `<p>${text}</p>`;

  // Single newline → <br>
  text = text.replace(/\n/g, '<br>');

  // Restore code blocks
  text = text.replace(/\x00CODE(\d+)\x00/g, (_, i) => codeBlocks[i]);
  text = text.replace(/\x00INLINE(\d+)\x00/g, (_, i) => inlineCodes[i]);

  return text;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ── Chat ──────────────────────────────────────────────────────
function newChat() {
  chatHistory = [];
  chatId      = uuid();
  chatTitle   = "New Chat";
  document.getElementById('messages').innerHTML = '';
  document.getElementById('chat-container').style.display  = 'none';
  document.getElementById('welcome-screen').style.display  = 'flex';
}

function askQ(question) {
  document.getElementById('msg-input').value = question;
  sendMessage();
}

function askFormula(name, formula) {
  askQ(`Explain the formula "${name}": ${formula}`);
}

async function sendMessage() {
  if (isLoading) return;
  const input = document.getElementById('msg-input');
  const message = input.value.trim();
  if (!message) return;

  // Show chat
  document.getElementById('welcome-screen').style.display = 'none';
  document.getElementById('chat-container').style.display = 'block';

  addMessage('user', message);
  chatHistory.push({ role: 'user', content: message });
  input.value = '';
  autoResize(input);

  // Typing indicator
  const typingId = addTypingIndicator();
  setLoading(true);

  try {
    const res  = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history: chatHistory.slice(0, -1) })
    });
    const data = await res.json();

    removeTypingIndicator(typingId);
    setLoading(false);

    if (data.success) {
      addMessage('assistant', data.response);
      chatHistory.push({ role: 'assistant', content: data.response });

      if (chatHistory.length === 2) chatTitle = message.substring(0, 50);

      saveChat();
      updateStatDisplay();

      if (window.MathJax) MathJax.typesetPromise();
    } else {
      addMessage('assistant', `❌ Error: ${data.message}`);
    }
  } catch (err) {
    removeTypingIndicator(typingId);
    setLoading(false);
    addMessage('assistant', `❌ Network error: ${err.message}`);
  }
}

function setLoading(state) {
  isLoading = state;
  const btn = document.getElementById('send-btn');
  btn.disabled = state;
}

function addMessage(role, content) {
  const messagesDiv = document.getElementById('messages');
  const id = 'msg-' + Date.now();
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const avatarHtml = role === 'user'
    ? `<div class="msg-avatar" id="user-av">${(window._username || 'U')[0].toUpperCase()}</div>`
    : `<div class="msg-avatar">⚛️</div>`;

  const actionsHtml = role === 'assistant' ? `
    <div class="msg-actions">
      <button class="msg-action-btn" onclick="copyMsg(this)">📋 Copy</button>
      <button class="msg-action-btn" onclick="bookmarkMsg(this, '${escAttr(content)}')">🔖 Save</button>
    </div>` : '';

  const row = document.createElement('div');
  row.className = `msg-row ${role}`;
  row.id = id;
  row.innerHTML = `
    ${avatarHtml}
    <div class="msg-body">
      <div class="msg-bubble">${role === 'assistant' ? renderMarkdown(content) : escHtml(content)}</div>
      <div class="msg-time">${time}</div>
      ${actionsHtml}
    </div>`;

  messagesDiv.appendChild(row);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
  return id;
}

function escAttr(str) {
  return str.replace(/'/g, '&#39;').replace(/"/g, '&quot;').replace(/\n/g, '\\n');
}

function addTypingIndicator() {
  const messagesDiv = document.getElementById('messages');
  const id = 'typing-' + Date.now();
  const row = document.createElement('div');
  row.className = 'msg-row assistant';
  row.id = id;
  row.innerHTML = `
    <div class="msg-avatar">⚛️</div>
    <div class="msg-body">
      <div class="msg-bubble">
        <div class="typing-indicator">
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
          <div class="typing-dot"></div>
        </div>
      </div>
    </div>`;
  messagesDiv.appendChild(row);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
  return id;
}

function removeTypingIndicator(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

// ── Copy & Bookmark ───────────────────────────────────────────
function copyMsg(btn) {
  const bubble = btn.closest('.msg-body').querySelector('.msg-bubble');
  const text = bubble.innerText;
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = '✅ Copied';
    setTimeout(() => btn.textContent = '📋 Copy', 2000);
  });
}

async function bookmarkMsg(btn, rawContent) {
  const content = rawContent.replace(/\\n/g, '\n');
  const res  = await fetch('/add_bookmark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ role: 'assistant', content })
  });
  const data = await res.json();
  if (data.added) {
    toast('Saved to bookmarks!', 'success');
    btn.textContent = '✅ Saved';
    updateStatDisplay();
  } else {
    toast('Already bookmarked', 'info');
  }
}

// ── Export ────────────────────────────────────────────────────
function exportChat() {
  if (!chatHistory.length) { toast('No chat to export', 'info'); return; }
  let text = `PhysicsAI Chat — ${chatTitle}\nDate: ${new Date().toLocaleString()}\n${'='.repeat(50)}\n\n`;
  chatHistory.forEach(m => {
    text += `${m.role === 'user' ? 'You' : 'PhysicsAI'}:\n${m.content}\n\n`;
  });
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `physicsai_${Date.now()}.txt`;
  a.click();
  toast('Chat exported!', 'success');
}

// ── Save / Load History ───────────────────────────────────────
async function saveChat() {
  await fetch('/save_chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, title: chatTitle, messages: chatHistory })
  });
  loadHistory();
}

async function loadHistory() {
  const res  = await fetch('/get_history');
  const data = await res.json();
  const list = document.getElementById('history-list');
  if (!data.success || !data.history.length) {
    list.innerHTML = '<div style="font-size:.75rem;color:var(--tm);padding:.2rem .1rem">No recent chats</div>';
    return;
  }
  list.innerHTML = '';
  data.history.forEach(chat => {
    const btn = document.createElement('button');
    btn.className = 'sidebar-btn';
    btn.textContent = '💬 ' + chat.title.substring(0, 26);
    btn.title = chat.title;
    btn.onclick = () => loadChat(chat);
    list.appendChild(btn);
  });
}

function loadChat(chat) {
  chatId      = chat.id;
  chatTitle   = chat.title;
  chatHistory = chat.messages;
  document.getElementById('messages').innerHTML = '';
  chatHistory.forEach(m => addMessage(m.role, m.content));
  document.getElementById('welcome-screen').style.display = 'none';
  document.getElementById('chat-container').style.display = 'block';
  if (window.MathJax) MathJax.typesetPromise();
}

// ── Stats ─────────────────────────────────────────────────────
async function updateStatDisplay() {
  const res  = await fetch('/get_stats');
  const data = await res.json();
  if (data.success) {
    document.getElementById('stat-questions').textContent = data.stats.total_questions;
  }
  const bRes  = await fetch('/get_bookmarks');
  const bData = await bRes.json();
  if (bData.success) {
    document.getElementById('stat-bookmarks').textContent = bData.bookmarks.length;
  }
}

// ── Quiz ──────────────────────────────────────────────────────
function openQuiz() {
  document.getElementById('quiz-modal').style.display = 'flex';
  document.getElementById('quiz-body').innerHTML = `
    <div class="quiz-topic-select">
      <p>Choose a topic to test yourself:</p>
      <div class="quiz-topics">
        ${['Electrostatics','Current Electricity','Magnetism','Electromagnetic Induction','Wave Optics','Modern Physics','Semiconductors']
          .map(t => `<button onclick="startQuiz('${t}')" class="quiz-topic-btn">${t}</button>`).join('')}
      </div>
    </div>`;
}

function closeQuiz() { document.getElementById('quiz-modal').style.display = 'none'; }

async function startQuiz(topic) {
  document.getElementById('quiz-body').innerHTML = `<div class="quiz-loading">⏳ Generating question on <strong>${topic}</strong>…</div>`;
  const res  = await fetch('/quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ topic })
  });
  const data = await res.json();
  if (!data.success) {
    document.getElementById('quiz-body').innerHTML = `<div style="color:var(--red)">❌ ${data.message}</div>`;
    return;
  }
  renderQuiz(data.quiz, topic);
}

function renderQuiz(q, topic) {
  const body = document.getElementById('quiz-body');
  body.innerHTML = `
    <div class="quiz-question">${escHtml(q.question)}</div>
    <div class="quiz-options" id="quiz-opts">
      ${q.options.map((opt, i) => `
        <button class="quiz-option" onclick="checkAnswer(this, '${String.fromCharCode(65+i)}', '${q.answer}', \`${escAttr(q.explanation)}\`, '${topic}')">
          ${escHtml(opt)}
        </button>`).join('')}
    </div>`;
}

function checkAnswer(btn, chosen, correct, explanation, topic) {
  const opts = document.querySelectorAll('.quiz-option');
  opts.forEach(o => o.disabled = true);

  if (chosen === correct) {
    btn.classList.add('correct');
    toast('Correct! 🎉', 'success');
  } else {
    btn.classList.add('wrong');
    opts.forEach(o => {
      if (o.textContent.trim().startsWith(correct)) o.classList.add('correct');
    });
    toast('Not quite — see explanation below', 'info');
  }

  const body = document.getElementById('quiz-body');
  body.insertAdjacentHTML('beforeend', `
    <div class="quiz-explanation">💡 ${explanation.replace(/\\n/g, '\n')}</div>
    <button class="quiz-next-btn" onclick="startQuiz('${topic}')">Next Question →</button>`);
}

// ── Bookmarks Modal ───────────────────────────────────────────
async function openBookmarks() {
  document.getElementById('bookmarks-modal').style.display = 'flex';
  const res  = await fetch('/get_bookmarks');
  const data = await res.json();
  const body = document.getElementById('bookmarks-body');
  if (!data.success || !data.bookmarks.length) {
    body.innerHTML = '<div class="no-bookmarks">No bookmarks yet.<br>Click 🔖 Save on any AI response to bookmark it.</div>';
    return;
  }
  body.innerHTML = data.bookmarks.map(b => `
    <div class="bookmark-item" id="bm-${b.id}">
      <div class="bookmark-meta">Saved ${new Date(b.bookmarked_at).toLocaleDateString()}</div>
      <div class="bookmark-content">${escHtml(b.content.substring(0, 300))}${b.content.length > 300 ? '…' : ''}</div>
      <button class="bookmark-del" onclick="deleteBookmark('${b.id}')">🗑 Remove</button>
    </div>`).join('');
}

function closeBookmarks() { document.getElementById('bookmarks-modal').style.display = 'none'; }

async function deleteBookmark(id) {
  await fetch('/delete_bookmark', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  });
  document.getElementById(`bm-${id}`)?.remove();
  updateStatDisplay();
  toast('Bookmark removed', 'info');
}

// ── Textarea auto-resize ──────────────────────────────────────
function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 140) + 'px';
}

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  // Store username for avatar
  const av = document.getElementById('user-av');
  if (av) window._username = av.textContent;

  const input = document.getElementById('msg-input');
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
  input.addEventListener('input', () => autoResize(input));

  // Close modals on overlay click
  document.getElementById('quiz-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeQuiz();
  });
  document.getElementById('bookmarks-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeBookmarks();
  });

  loadHistory();
  updateStatDisplay();
});
