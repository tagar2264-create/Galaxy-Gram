import { io } from 'socket.io-client';
import './style.css';
import { openDialog } from './ui/modal.js';
import { icon } from './ui/icons.js';
import { openStickerPicker, stickerMarkup } from './ui/stickers.js';

const API = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3000' : '');
const root = document.querySelector('#app');
let token = localStorage.getItem('galaxy_token');
let me = JSON.parse(localStorage.getItem('galaxy_user') || 'null');
let socket;
let activeTab = 'global';
let activeConversation = null;
let conversations = [];
const SCREEN_MODE_KEY = 'galaxy_screen_mode';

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
  applyScreenMode();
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
function avatar(user, small = false) {
  const image = user.avatarData ? `<img class="avatar-photo" src="${escapeHtml(user.avatarData)}" alt="" loading="lazy">` : initials(user.displayName);
  const frame = ['av-1','av-2','av-3'].includes(user.avatarFrame) ? `<img class="avatar-frame" src="/assets/frames/${user.avatarFrame}.png" alt="" aria-hidden="true">` : '';
  return `<div class="avatar ${small ? 'small' : ''} ${frame ? 'has-frame' : ''}" style="--avatar:${escapeHtml(user.avatarColor || '#8b5cf6')}">${image}${frame}</div>`;
}
function messageMarkup(m) {
  const mine = m.user.id === me.id;
  const time = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
  const stickerMatch = /^\[\[sticker:(\d+)\]\]$/.exec(String(m.body || ''));
  const sticker = stickerMatch ? stickerMarkup(stickerMatch[1]) : null;
  const content = sticker || escapeHtml(m.body);
  return `<article class="message ${mine ? 'mine' : ''}" data-message="${m.id}">${avatar(m.user, true)}<div class="message-main"><div class="message-meta"><b>${escapeHtml(mine ? 'Вы' : m.user.displayName)}</b><span>@${escapeHtml(m.user.username)}</span><time>${time}</time></div><div class="bubble ${sticker ? 'sticker-bubble' : ''}">${content}</div></div></article>`;
}
function applyAppearance(prefs = JSON.parse(localStorage.getItem('galaxy_preferences') || '{}')) {
  const style = document.documentElement.style;
  const accent = /^#[0-9a-f]{6}$/i.test(prefs.accent || '') ? prefs.accent : '#9b72f5';
  const frame = /^#[0-9a-f]{6}$/i.test(prefs.frameColor || '') ? prefs.frameColor : '#49346d';
  const font = /^#[0-9a-f]{6}$/i.test(prefs.fontColor || '') ? prefs.fontColor : '#f6f2ff';
  style.setProperty('--purple', accent);
  style.setProperty('--purple2', `color-mix(in srgb, ${accent} 76%, #24133f)`);
  style.setProperty('--frame-color', frame);
  style.setProperty('--font-color', font);
  document.documentElement.classList.toggle('effects-enabled', prefs.particles !== false);
  document.documentElement.classList.toggle('compact-chats', Boolean(prefs.compact));
  setAmbientEffect(prefs.particles === false ? 'none' : (prefs.ambientEffect || 'snow'));
}

async function renderChat() {
  root.innerHTML = `<div class="app-shell"><aside class="sidebar"><div class="side-brand"><div class="brand-mini">✦</div><span>galaxy<span class="dot">.</span></span><button class="icon-btn mobile-close" id="close-sidebar" title="Закрыть меню" aria-label="Закрыть меню">${icon('close')}</button></div><div class="side-search"><span>${icon('search')}</span><input placeholder="Поиск" aria-label="Поиск" /></div><div class="side-label">МЕНЮ</div><button class="nav-item active" data-tab="global"><span class="nav-icon">${icon('chat')}</span><span>Общий чат</span><i class="online-dot"></i></button><button class="nav-item" data-tab="direct"><span class="nav-icon">${icon('send')}</span><span>Новый личный чат</span></button><button class="nav-item" data-tab="groups"><span class="nav-icon">${icon('users')}</span><span>Создать группу</span></button><button class="nav-item" data-tab="saved"><span class="nav-icon">${icon('bookmark')}</span><span>Избранное</span></button><div class="side-label conversation-label">МОИ ЧАТЫ</div><div id="conversation-list" class="conversation-list"></div><div class="side-bottom"><div class="profile-row">${avatar(me)}<div class="profile-info"><b>${escapeHtml(me.displayName)}</b><span>@${escapeHtml(me.username)}</span></div><button class="icon-btn" id="logout" title="Выйти" aria-label="Выйти">${icon('logout')}</button></div><div class="server-status"><i></i> Подключение активно</div></div></aside><main class="main-panel"><header class="topbar"><button class="icon-btn menu-open" id="open-sidebar" title="Открыть меню" aria-label="Открыть меню">${icon('menu')}</button><div class="chat-heading"><div class="room-avatar">✦</div><div><h2>Общий чат</h2><p><i></i> Все участники Galaxy</p></div></div><div class="top-actions"><button class="icon-btn" id="search-action" title="Поиск" aria-label="Поиск">${icon('search')}</button><button class="icon-btn" id="settings-action" title="Настройки" aria-label="Настройки">${icon('settings')}</button></div></header><section class="chat-area"><div class="welcome"><div class="welcome-orb">✦</div><h3>Добро пожаловать в Galaxy</h3><p>Здесь начинается ваше общение. Напишите первое сообщение!</p></div><div class="messages" id="messages"></div></section><form class="composer" id="message-form"><button type="button" class="attach-btn" id="sticker-action" title="Стикеры" aria-label="Открыть стикеры">${icon('smile')}</button><input id="message-input" maxlength="4000" placeholder="Написать сообщение…" autocomplete="off"/><button class="send-btn" type="submit" title="Отправить" aria-label="Отправить">${icon('arrow', 19)}</button></form><div class="composer-hint">Enter — отправить <span>Galaxy Messenger · ранняя версия</span></div></main></div>`;
  const savedPrefs = JSON.parse(localStorage.getItem('galaxy_preferences') || '{}');
  applyScreenMode();
  applyAppearance(savedPrefs);
  const sideSearch = root.querySelector('.side-search input');
  sideSearch?.addEventListener('keydown', (event) => { if (event.key === 'Enter' && sideSearch.value.trim()) filterLoadedMessages(sideSearch.value.trim()); });
  root.querySelector('#logout').addEventListener('click', logout);
  root.querySelector('.profile-row').addEventListener('click', openProfile);
  root.querySelector('.profile-row').style.cursor = 'pointer';
  root.querySelector('#settings-action').addEventListener('click', openSettings);
  root.querySelector('#search-action').addEventListener('click', openSearch);
  root.querySelector('#sticker-action').addEventListener('click', () => openStickerPicker(sendSticker));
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
    const answer = await openDialog({ title: 'Новый личный чат', description: `Доступно пользователей: ${candidates.length}. Введи точный ник.`, fields: [{ name: 'username', label: 'Имя пользователя', placeholder: 'например, starlord', required: true }] , submitLabel: 'Открыть чат' });
    if (!answer) return;
    const target = candidates.find(u => u.username.toLowerCase() === answer.username.trim().replace(/^@/, '').toLowerCase());
    if (!target) return showToast('Пользователь не найден');
    const result = await api('/api/conversations', { method:'POST', body:JSON.stringify({ type:'direct', memberIds:[target.id] }) });
    await refreshConversations(); await openConversation(result.conversation.id);
  } catch (e) { showToast(e.message); }
}
async function createGroupChat() {
  try {
    const { users } = await api('/api/users');
    const answer = await openDialog({ title: 'Создать группу', description: 'Укажи название и ники участников через запятую.', fields: [{ name: 'title', label: 'Название группы', placeholder: 'Наша команда', required: true }, { name: 'members', label: 'Участники', placeholder: '@alex, maria' }], submitLabel: 'Создать группу' });
    if (!answer || !answer.title.trim()) return;
    const wanted = answer.members.split(',').map(x => x.trim().replace(/^@/, '').toLowerCase()).filter(Boolean);
    const memberIds = users.filter(u => u.id !== me.id && wanted.includes(u.username.toLowerCase())).map(u => u.id);
    const missing = wanted.filter(name => !users.some(u => u.username.toLowerCase() === name));
    if (missing.length) showToast(`Не найдены: ${missing.map(x => '@' + x).join(', ')}`);
    const result = await api('/api/conversations', { method:'POST', body:JSON.stringify({ type:'group', title:answer.title.trim(), memberIds }) });
    await refreshConversations(); await openConversation(result.conversation.id);
  } catch (e) { showToast(e.message); }
}
function sendSticker(id) {
  if (!socket?.connected) return showToast('Нет соединения с сервером');
  const body = `[[sticker:${id}]]`;
  if (activeConversation) socket.emit('conversation:message:send', { conversationId: activeConversation.id, body });
  else socket.emit('message:send', { body });
}
async function openProfile() {
  const result = await openDialog({ title: 'Мой профиль', description: 'Изменения сохраняются в аккаунте и будут видны на других устройствах.', fields: [
    { name: 'displayName', label: 'Отображаемое имя', value: me.displayName || '', required: true },
    { name: 'bio', type: 'textarea', label: 'О себе', value: me.bio || '', placeholder: 'Расскажи немного о себе', rows: 3 },
    { name: 'avatarFile', type: 'file', label: 'Фотография профиля', accept: 'image/png,image/jpeg,image/webp' },
    { name: 'avatarFrame', type: 'select', label: 'Рамка аватара', value: me.avatarFrame || 'none', options: [
      { value: 'none', label: 'Без рамки' }, { value: 'av-1', label: 'Фиолетовая' },
      { value: 'av-2', label: 'Космическая' }, { value: 'av-3', label: 'Звёздная' }
    ] }
  ], submitLabel: 'Сохранить профиль', wide: true });
  if (!result) return;
  try {
    const payload = { displayName: result.displayName.trim(), bio: result.bio.trim(), avatarFrame: result.avatarFrame };
    const file = result.avatarFile;
    if (file && file.size) {
      if (file.size > 1.5 * 1024 * 1024) return showToast('Изображение должно быть меньше 1,5 МБ');
      if (!['image/png','image/jpeg','image/webp'].includes(file.type)) return showToast('Поддерживаются PNG, JPG и WebP');
      payload.avatarData = await new Promise((resolve, reject) => {
        const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Не удалось прочитать изображение')); reader.readAsDataURL(file);
      });
    }
    const data = await api('/api/me/profile', { method: 'PATCH', body: JSON.stringify(payload) });
    me = data.user; localStorage.setItem('galaxy_user', JSON.stringify(me));
    const row = root.querySelector('.profile-row');
    row.innerHTML = `${avatar(me)}<div class="profile-info"><b>${escapeHtml(me.displayName)}</b><span>@${escapeHtml(me.username)}</span></div><button class="icon-btn" id="logout" title="Выйти" aria-label="Выйти">${icon('logout')}</button>`;
    row.querySelector('#logout').addEventListener('click', (event) => { event.stopPropagation(); logout(); });
    row.addEventListener('click', openProfile); row.style.cursor = 'pointer';
    showToast('Профиль сохранён');
  } catch (error) { showToast(error.message); }
}

async function openSettings() {
  const prefs = JSON.parse(localStorage.getItem('galaxy_preferences') || '{}');
  const result = await openDialog({ title: 'Настройки Galaxy', description: 'Эффекты, экран и точная настройка цветов. Цвета можно выбирать через палитру RGB.', fields: [
    { name: 'particles', type: 'checkbox', label: 'Включить визуальные эффекты', checked: prefs.particles !== false },
    { name: 'ambientEffect', type: 'select', label: 'Визуал', value: prefs.ambientEffect || 'snow', options: [
      { value: 'snow', label: '❄ Снег' },
      { value: 'hearts', label: '♥ Сердечки' },
      { value: 'none', label: 'Без эффекта' }
    ] },
    { name: 'compact', type: 'checkbox', label: 'Компактный список чатов', checked: Boolean(prefs.compact) },
    { name: 'sounds', type: 'checkbox', label: 'Звуковые уведомления', checked: Boolean(prefs.sounds) },
    { name: 'screenMode', type: 'select', label: 'Формат и растяжение экрана', value: prefs.screenMode || localStorage.getItem(SCREEN_MODE_KEY) || 'standard', options: [
      { value: 'standard', label: 'Стандарт — без искажения' },
      { value: '16:9', label: '16:9 — широкоформатный' },
      { value: '4:3', label: '4:3 — классический' },
      { value: '5:4', label: '5:4 — компактный' }
    ] },
    { name: 'accent', type: 'color', label: 'Основной цвет / акцент', value: prefs.accent || '#9b72f5' },
    { name: 'frameColor', type: 'color', label: 'Цвет рамок и границ', value: prefs.frameColor || '#49346d' },
    { name: 'fontColor', type: 'color', label: 'Цвет основного шрифта', value: prefs.fontColor || '#f6f2ff' }
  ], submitLabel: 'Сохранить оформление', wide: true });
  if (!result) return;
  result.particles = Boolean(result.particles);
  localStorage.setItem('galaxy_preferences', JSON.stringify(result));
  localStorage.setItem(SCREEN_MODE_KEY, result.screenMode || 'standard');
  applyAppearance(result);
  applyScreenMode();
  showToast('Оформление сохранено на этом устройстве');
}

// GitGram screen-format feature, adapted to Galaxy's responsive shell.
function applyScreenMode() {
  const prefs = JSON.parse(localStorage.getItem('galaxy_preferences') || '{}');
  const mode = prefs.screenMode || localStorage.getItem(SCREEN_MODE_KEY) || 'standard';
  const width = window.innerWidth;
  const height = window.innerHeight;
  root.classList.toggle('screen-stretched', mode !== 'standard');
  if (mode === 'standard' || !['16:9', '4:3', '5:4'].includes(mode)) {
    root.style.cssText = '';
    return;
  }
  const ratios = { '16:9': 16 / 9, '4:3': 4 / 3, '5:4': 5 / 4 };
  const ratio = width < height ? 1 / ratios[mode] : ratios[mode];
  const logicalWidth = Math.round(height * ratio);
  root.style.position = 'fixed';
  root.style.inset = 'auto';
  root.style.left = '0';
  root.style.top = '0';
  root.style.width = `${logicalWidth}px`;
  root.style.height = `${height}px`;
  root.style.transform = `scaleX(${width / logicalWidth})`;
  root.style.transformOrigin = '0 0';
}
window.addEventListener('resize', applyScreenMode, { passive: true });

async function openSearch() {
  const result = await openDialog({ title: 'Поиск по чатам', description: 'Поиск по загруженным сообщениям текущего экрана.', fields: [{ name: 'query', label: 'Текст для поиска', placeholder: 'Введите слово или фразу', required: true }], submitLabel: 'Найти' });
  if (!result) return;
  filterLoadedMessages(result.query.trim());
}
function filterLoadedMessages(rawQuery) {
  const query = rawQuery.toLocaleLowerCase();
  let found = 0;
  root.querySelectorAll('#messages .message').forEach((item) => {
    const match = item.textContent.toLocaleLowerCase().includes(query);
    item.classList.toggle('search-dimmed', !match);
    if (match) found++;
  });
  showToast(found ? `Найдено сообщений: ${found}` : 'Совпадений в загруженных сообщениях нет');
  if (found) root.querySelector('#messages .message:not(.search-dimmed)')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

async function showSavedMessages() {
  try { const { messages } = await api('/api/saved'); const list = root.querySelector('#messages'); activeConversation = null;
    root.querySelector('.chat-heading h2').textContent = 'Избранное'; root.querySelector('.chat-heading p').textContent = 'Сохранённые сообщения';
    list.innerHTML = messages.map(m => `<article class="message"><div class="message-main"><div class="message-meta"><b>${escapeHtml(m.title || 'Сохранённое сообщение')}</b></div><div class="bubble">${escapeHtml(m.body)}</div></div></article>`).join('') || '<div class="conversation-empty">Сохранённых сообщений пока нет</div>';
  } catch (e) { showToast(e.message); }
}
function showToast(message) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = message; root.append(el); setTimeout(() => el.remove(), 2800); }
function logout() { setAmbientEffect('none'); socket?.disconnect(); socket = null; token = null; me = null; localStorage.removeItem('galaxy_token'); localStorage.removeItem('galaxy_user'); renderAuth(); }
async function boot() {
  if (token) {
    try { const data = await api('/api/me'); me = data.user; localStorage.setItem('galaxy_user', JSON.stringify(me)); return renderChat(); }
    catch { logout(); return; }
  }
  renderAuth();
}
boot();

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js').catch(() => {});
