import { io } from 'socket.io-client';
import './style.css';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3000' : '');
const root = document.querySelector('#app');
let token = localStorage.getItem('galaxy_token');
let me = JSON.parse(localStorage.getItem('galaxy_user') || 'null');
let socket;
let activeTab = 'global';
let activeConversation = null;
let conversations = [];

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials = (name) => escapeHtml((name || '?').slice(0, 1).toUpperCase());
async function api(path, options = {}) {
  const response = await fetch(`${API}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Ошибка запроса');
  return data;
}
function saveSession(data) {
  token = data.token; me = data.user;
  localStorage.setItem('galaxy_token', token); localStorage.setItem('galaxy_user', JSON.stringify(me));
  renderChat();
}
function renderAuth() {
  root.innerHTML = `<main class="auth-shell"><div class="auth-glow"></div><section class="auth-card"><div class="brand-mark">✦</div><div class="eyebrow">ТВОЁ ПРОСТРАНСТВО ОБЩЕНИЯ</div><h1>Galaxy<span>.</span></h1><p class="muted">Общение без границ. Начни с простого.</p><div class="auth-switch"><button class="switch active" data-mode="login">Войти</button><button class="switch" data-mode="register">Создать аккаунт</button></div><form id="auth-form"><label>Никнейм<input name="username" autocomplete="username" placeholder="например, starlord" required minlength="3" maxlength="24" /></label><label>Пароль<input name="password" type="password" autocomplete="current-password" placeholder="Минимум 8 символов" required minlength="8" maxlength="128" /></label><label id="display-field" class="hidden">Отображаемое имя<input name="displayName" maxlength="32" placeholder="Как тебя называть?" /></label><button class="primary wide" type="submit" id="auth-submit">Войти в Galaxy <span>→</span></button><div class="form-error" id="auth-error"></div></form><div class="auth-foot">Твои сообщения. Твоё пространство.</div></section></main>`;
  let mode = 'login';
  root.querySelectorAll('[data-mode]').forEach(btn => btn.addEventListener('click', () => {
    mode = btn.dataset.mode;
    root.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('active', b === btn));
    root.querySelector('#display-field').classList.toggle('hidden', mode !== 'register');
    root.querySelector('[name=password]').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    root.querySelector('#auth-submit').innerHTML = mode === 'login' ? 'Войти в Galaxy <span>→</span>' : 'Создать аккаунт <span>→</span>';
    root.querySelector('#auth-error').textContent = '';
  }));
  root.querySelector('#auth-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const button = root.querySelector('#auth-submit'); button.disabled = true; button.textContent = 'Подождите…';
    try {
      const data = await api(`/api/auth/${mode === 'login' ? 'login' : 'register'}`, { method: 'POST', body: JSON.stringify({ username: form.get('username'), password: form.get('password'), displayName: form.get('displayName') || form.get('username') }) });
      saveSession(data);
    } catch (err) { root.querySelector('#auth-error').textContent = err.message; button.disabled = false; button.innerHTML = mode === 'login' ? 'Войти в Galaxy <span>→</span>' : 'Создать аккаунт <span>→</span>'; }
  });
}
function avatar(user, small = false) { return `<div class="avatar ${small ? 'small' : ''}" style="--avatar:${escapeHtml(user.avatarColor || '#8b5cf6')}">${initials(user.displayName)}</div>`; }
function messageMarkup(m) {
  const mine = m.user.id === me.id;
  const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  return `<article class="message ${mine ? 'mine' : ''}" data-message="${m.id}">${avatar(m.user, true)}<div class="message-main"><div class="message-meta"><b>${escapeHtml(mine ? 'Вы' : m.user.displayName)}</b><span>@${escapeHtml(m.user.username)}</span><time>${time}</time></div><div class="bubble">${escapeHtml(m.body)}</div></div></article>`;
}
async function renderChat() {
  root.innerHTML = `<div class="app-shell"><aside class="sidebar"><div class="side-brand"><div class="brand-mini">✦</div><span>galaxy<span class="dot">.</span></span><button class="icon-btn mobile-close" id="close-sidebar">×</button></div><div class="side-search"><span>⌕</span><input placeholder="Поиск" /></div><div class="side-label">МЕНЮ</div><button class="nav-item active" data-tab="global"><span class="nav-icon">◉</span><span>Общий чат</span><i class="online-dot"></i></button><button class="nav-item" data-tab="direct"><span class="nav-icon">✉</span><span>Новый личный чат</span></button><button class="nav-item" data-tab="groups"><span class="nav-icon">♧</span><span>Создать группу</span></button><button class="nav-item" data-tab="saved"><span class="nav-icon">◇</span><span>Избранное</span></button><div class="side-label conversation-label">МОИ ЧАТЫ</div><div id="conversation-list" class="conversation-list"></div><div class="side-bottom"><div class="profile-row">${avatar(me)}<div class="profile-info"><b>${escapeHtml(me.displayName)}</b><span>@${escapeHtml(me.username)}</span></div><button class="icon-btn" id="logout" title="Выйти">↗</button></div><div class="server-status"><i></i> Подключение активно</div></div></aside><main class="main-panel"><header class="topbar"><button class="icon-btn menu-open" id="open-sidebar">☰</button><div class="chat-heading"><div class="room-avatar">✦</div><div><h2>Общий чат</h2><p><i></i> Все участники Galaxy</p></div></div><div class="top-actions"><button class="icon-btn" title="Поиск">⌕</button><button class="icon-btn" title="Настройки">⚙</button></div></header><section class="chat-area"><div class="welcome"><div class="welcome-orb">✦</div><h3>Добро пожаловать в Galaxy</h3><p>Здесь начинается ваше общение. Напишите первое сообщение!</p></div><div class="messages" id="messages"></div></section><form class="composer" id="message-form"><button type="button" class="attach-btn" title="Вложения — следующий этап">＋</button><input id="message-input" maxlength="4000" placeholder="Написать сообщение…" autocomplete="off"/><button class="send-btn" type="submit" title="Отправить">➤</button></form><div class="composer-hint">Enter — отправить <span>Galaxy Messenger · ранняя версия</span></div></main></div>`;
  root.querySelector('#logout').addEventListener('click', logout);
  root.querySelector('#open-sidebar').addEventListener('click', () => root.querySelector('.sidebar').classList.add('open'));
  root.querySelector('#close-sidebar').addEventListener('click', () => root.querySelector('.sidebar').classList.remove('open'));
  root.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', async () => {
    const action = b.dataset.tab; root.querySelector('.sidebar').classList.remove('open');
    if (action === 'direct') return startDirectChat();
    if (action === 'groups') return createGroupChat();
    if (action === 'saved') return showSavedMessages();
  }));
  const list = root.querySelector('#messages');
  activeConversation = null;
  await refreshConversations();
  try {
    const { messages } = await api('/api/messages');
    list.innerHTML = messages.map(messageMarkup).join(''); list.scrollTop = list.scrollHeight;
  } catch (e) { if (e.message.includes('Сессия') || e.message.includes('авторизац')) return logout(); }
  socket = io(API, { auth: { token } });
  socket.on('connect_error', err => { if (/сесс|авторизац/i.test(err.message)) logout(); });
  socket.on('message:new', m => {
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
    list.insertAdjacentHTML('beforeend', messageMarkup(m));
    if (nearBottom) list.scrollTop = list.scrollHeight;
  });
  socket.on('message:error', msg => showToast(msg));
  socket.on('conversation:message:new', m => { if (activeConversation && Number(m.conversationId) === Number(activeConversation.id)) { const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120; list.insertAdjacentHTML('beforeend', messageMarkup(m)); if (nearBottom) list.scrollTop = list.scrollHeight; } });
  root.querySelector('#message-form').addEventListener('submit', e => {
    e.preventDefault(); const input = root.querySelector('#message-input'); const body = input.value.trim();
    if (!body || !socket?.connected) return;
    if (activeConversation) socket.emit('conversation:message:send', { conversationId: activeConversation.id, body });
    else socket.emit('message:send', { body });
    input.value = ''; input.focus();
  });
}
async function refreshConversations() {
  try {
    const data = await api('/api/conversations'); conversations = data.conversations || [];
    const host = root.querySelector('#conversation-list'); if (!host) return;
    host.innerHTML = conversations.map(c => `<button class="conversation-item" data-conversation="${c.id}"><span class="conversation-icon">${c.type === 'group' ? '♧' : c.type === 'channel' ? '◈' : '✉'}</span><span class="conversation-title">${escapeHtml(c.title || 'Личный чат')}</span><span class="conversation-count">${c.member_count || 2}</span></button>`).join('') || '<div class="conversation-empty">Пока нет чатов</div>';
    host.querySelectorAll('[data-conversation]').forEach(btn => btn.addEventListener('click', () => openConversation(Number(btn.dataset.conversation))));
  } catch (e) { showToast(e.message); }
}
async function openConversation(id) {
  const convo = conversations.find(c => Number(c.id) === id); if (!convo) return;
  if (activeConversation && socket?.connected) socket.emit('conversation:leave', activeConversation.id);
  activeConversation = convo;
  const heading = root.querySelector('.chat-heading h2'); if (heading) heading.textContent = convo.title || 'Личный чат';
  const sub = root.querySelector('.chat-heading p'); if (sub) sub.innerHTML = `<i></i> ${convo.member_count || 2} участника`;
  const list = root.querySelector('#messages');
  try { const data = await api(`/api/conversations/${id}/messages`); list.innerHTML = data.messages.map(messageMarkup).join(''); list.scrollTop = list.scrollHeight; socket?.emit('conversation:join', id); }
  catch (e) { showToast(e.message); }
}
async function startDirectChat() {
  try {
    const { users } = await api('/api/users');
    const candidates = users.filter(u => u.id !== me.id);
    if (!candidates.length) return showToast('Пока нет других пользователей');
    const hint = candidates.slice(0, 20).map(u => `@${u.username}`).join(', ');
    const username = prompt(`Кому написать? Введи ник без @.\nДоступны: ${hint}`); if (!username) return;
    const target = candidates.find(u => u.username.toLowerCase() === username.trim().replace(/^@/,'').toLowerCase());
    if (!target) return showToast('Пользователь не найден');
    const result = await api('/api/conversations', { method:'POST', body:JSON.stringify({ type:'direct', memberIds:[target.id] }) });
    await refreshConversations(); await openConversation(result.conversation.id);
  } catch (e) { showToast(e.message); }
}
async function createGroupChat() {
  const title = prompt('Название группы:'); if (!title?.trim()) return;
  try {
    const { users } = await api('/api/users');
    const names = users.filter(u => u.id !== me.id).slice(0,30).map(u => `@${u.username}`).join(', ');
    const raw = prompt(`Участники через запятую (ники без @).\n${names}`) || '';
    const wanted = raw.split(',').map(x => x.trim().replace(/^@/,'').toLowerCase()).filter(Boolean);
    const memberIds = users.filter(u => wanted.includes(u.username.toLowerCase())).map(u => u.id);
    const result = await api('/api/conversations', { method:'POST', body:JSON.stringify({ type:'group', title:title.trim(), memberIds }) });
    await refreshConversations(); await openConversation(result.conversation.id);
  } catch (e) { showToast(e.message); }
}
async function showSavedMessages() {
  try { const { messages } = await api('/api/saved'); const list = root.querySelector('#messages'); activeConversation = null;
    root.querySelector('.chat-heading h2').textContent = 'Избранное'; root.querySelector('.chat-heading p').textContent = 'Сохранённые сообщения';
    list.innerHTML = messages.map(m => `<article class="message"><div class="message-main"><div class="message-meta"><b>${escapeHtml(m.title || 'Сохранённое сообщение')}</b></div><div class="bubble">${escapeHtml(m.body)}</div></div></article>`).join('') || '<div class="conversation-empty">Сохранённых сообщений пока нет</div>';
  } catch (e) { showToast(e.message); }
}
function showToast(message) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = message; root.append(el); setTimeout(() => el.remove(), 2800); }
function logout() { socket?.disconnect(); socket = null; token = null; me = null; localStorage.removeItem('galaxy_token'); localStorage.removeItem('galaxy_user'); renderAuth(); }
async function boot() {
  if (token) {
    try { const data = await api('/api/me'); me = data.user; localStorage.setItem('galaxy_user', JSON.stringify(me)); return renderChat(); }
    catch { logout(); return; }
  }
  renderAuth();
}
boot();

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
