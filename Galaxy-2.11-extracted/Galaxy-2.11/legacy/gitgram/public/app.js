/* GitGram client */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ICONS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', back: '<path d="M19 12H5M12 19l-7-7 7-7"/>', x: '<path d="M18 6L6 18M6 6l12 12"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  clip: '<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 01-7.8-7.8l8.6-8.6a3.7 3.7 0 015.2 5.2l-8.6 8.6a1.8 1.8 0 01-2.6-2.6l7.9-7.9"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>', send: '<path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0114 0M16 4.5a3.5 3.5 0 010 7M18 14a7 7 0 013.5 6"/>',
  megaphone: '<path d="M3 11v2a1 1 0 001 1h2l5 4V6L6 10H4a1 1 0 00-1 1zM15 9a4 4 0 010 6M18 6.5a8 8 0 010 11"/>', bookmark: '<path d="M6 3h12v18l-6-4-6 4z"/>',
  sliders: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>', moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
  logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
  palette: '<path d="M12 3a9 9 0 100 18c1.1 0 2-.9 2-2 0-.5-.2-1-.5-1.3-.3-.3-.5-.8-.5-1.2 0-1.1.9-2 2-2h2.3a3.7 3.7 0 003.7-3.7C21 6.9 17 3 12 3z"/><path d="M7.5 11h.01M10 7h.01M15 7h.01"/>',
  monitor: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>', snow: '<path d="M12 2v20M4.9 7l14.2 10M19.1 7L4.9 17"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>',
  gem: '<path d="M6 3h12l4 6-10 12L2 9zM2 9h20"/>', gift: '<path d="M20 12v9H4v-9M2 7h20v5H2zM12 22V7M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>',
  reply: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 016 6v3"/>', edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>', copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
  call: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6 19.8 19.8 0 01-3.1-8.7A2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>', more: '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/>',
  micoff: '<path d="M3 3l18 18"/><path d="M9 9v2a3 3 0 005.1 2.1M15 9.3V6a3 3 0 00-5.9-.8"/><path d="M5 11a7 7 0 0011.6 5.3M19 11a7 7 0 01-.7 3M12 18v3"/>',
  story: '<circle cx="12" cy="12" r="9" stroke-dasharray="3 2.6"/><path d="M12 8v8M8 12h8"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  camera: '<path d="M23 19a2 2 0 01-2 2H3a2 2 0 01-2-2V8a2 2 0 012-2h4l2-3h6l2 3h4a2 2 0 012 2z"/><circle cx="12" cy="13" r="4"/>'
};
const ic = n => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[n] || ''}</svg>`;
function hydrate(root = document) { root.querySelectorAll('[data-ic]:not([data-done])').forEach(el => { el.innerHTML = ic(el.dataset.ic); el.dataset.done = '1'; }); }
const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '👎'];
let STICKERS = [1, 2, 3, 4, 5];
let autoTried = false, seen = new Set();
let token = LS.get('gg_token', ''), socket, me, chats = [], cur = null, msgs = [], replyTo = null, editing = null, filter = 'all', typingT = {}, searchTimer;
const emit = (ev, data) => new Promise((res, rej) => socket.emit(ev, data, r => (r && r.ok) ? res(r) : rej(new Error((r && r.error) || 'Ошибка'))));
const api = async (url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: token || '' }, body: JSON.stringify(body || {}) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Ошибка'); return j;
};

/* ================= ТЕМА ================= */
function isMobile() { const m = LS.get('gg_ui', 'auto'); return m === 'phone' || (m === 'auto' && innerWidth <= 800); }
function applyMobile() { document.body.classList.toggle('mobile', isMobile()); applyScreen(); }
addEventListener('resize', applyMobile);
function applyTheme() { const d = LS.get('gg_dark', true), th = LS.get('gg_theme', 'telegram'), f = LS.get('gg_font', 'standard'); document.body.className = (d ? 'dark' : 'light') + ' theme-' + th + (f !== 'standard' ? ' font-' + f : '') + (isMobile() ? ' mobile' : '') + (cur ? ' in-chat' : '') + (LS.get('gg_compact', false) ? ' compact' : ''); applyColor(); const sw = $('#theme-sw'); if (sw) sw.classList.toggle('on', d); }
function hexToHsl(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function applyColor() {
  const c = LS.get('gg_color', ''), st = document.body.style, vars = ['--bg', '--side', '--panel', '--hover', '--active', '--accent', '--own', '--other', '--line'];
  if (!/^#[0-9a-f]{6}$/i.test(c)) { vars.forEach(v => st.removeProperty(v)); return; }
  const [h, sat] = hexToHsl(c), d = LS.get('gg_dark', true), tint = Math.min(35, Math.max(12, sat * 0.4)), strong = Math.min(60, Math.max(25, sat * 0.6));
  const set = (k, l, sa = tint) => st.setProperty(k, `hsl(${h} ${sa}% ${l}%)`);
  st.setProperty('--accent', c);
  if (d) { set('--bg', 14); set('--side', 10); set('--panel', 17); set('--hover', 20); set('--line', 6); set('--other', 15); set('--own', 30, strong); set('--active', 30, strong); }
  else { set('--bg', 93); st.setProperty('--side', '#fff'); set('--panel', 96); set('--hover', 94); set('--line', 88); st.setProperty('--other', '#fff'); set('--own', 88, 60); st.setProperty('--active', c); }
}
function applyBrand() {
  const nick = LS.get('gg_brand', 'default') === 'nick' && me && me.name;
  const t = nick ? me.name : 'GitGram', el = $('#brand-name'); if (el) el.textContent = t; document.title = t;
}
const RATIOS = { '16/9': 16 / 9, '4/3': 4 / 3, '5/4': 5 / 4 };
function applyScreen() {
  const st = $('#stage'); if (!st) return; const m = LS.get('gg_screen', 'standard'), W = innerWidth, H = innerHeight;
  if (!RATIOS[m] || m === '16/9') { st.style.cssText = ''; return; } // стандарт: интерфейс подстраивается под окно без искажений
  const ratio = W < H ? 1 / RATIOS[m] : RATIOS[m]; // на телефоне в вертикальном положении формат переворачивается (3:4, 4:5)
  const vw = Math.round(H * ratio); // рисуем интерфейс в окне нужного формата и растягиваем по ширине на всё окно
  st.style.cssText = `inset:auto;left:0;top:0;right:auto;bottom:auto;width:${vw}px;height:${H}px;transform:scaleX(${W / vw});transform-origin:0 0`;
}
addEventListener('resize', applyScreen);
function applyBg() { const m = $('#main'); if (m) m.dataset.bg = (me && me.plus && me.activeBg) || 'default'; }
applyTheme(); applyScreen(); hydrate();

/* ================= СНЕГ ================= */
const snowCfg = Object.assign({ on: true, size: 3, speed: 4, count: 120 }, LS.get('gg_snow', {}));
const cv = $('#snow'), cx = cv.getContext('2d'); let flakes = [];
function resizeSnow() { cv.width = innerWidth; cv.height = innerHeight; }
addEventListener('resize', resizeSnow); resizeSnow();
function makeFlake(top) { return { x: Math.random() * cv.width, y: top ? -10 : Math.random() * cv.height, r: (0.4 + Math.random() * 0.9), d: Math.random() * Math.PI * 2, v: 0.5 + Math.random() }; }
function syncFlakes() { while (flakes.length < snowCfg.count) flakes.push(makeFlake(false)); flakes.length = Math.min(flakes.length, snowCfg.count); }
function drawSnow() {
  cx.clearRect(0, 0, cv.width, cv.height);
  if (snowCfg.on) {
    cx.fillStyle = 'rgba(255,255,255,.85)';
    for (const f of flakes) {
      f.d += 0.01; f.y += f.v * snowCfg.speed * 0.5; f.x += Math.sin(f.d) * 0.6 * (snowCfg.speed / 4);
      if (f.y > cv.height + 10) { Object.assign(f, makeFlake(true)); }
      if (f.x > cv.width + 10) f.x = -10; if (f.x < -10) f.x = cv.width + 10;
      cx.beginPath(); cx.arc(f.x, f.y, f.r * snowCfg.size, 0, 6.283); cx.fill();
    }
  }
  requestAnimationFrame(drawSnow);
}
syncFlakes(); drawSnow();
const saveSnow = () => { LS.set('gg_snow', snowCfg); syncFlakes(); };

/* ================= ВХОД ================= */
let aLogin = '', aTemp = '';
let deviceId = LS.get('gg_device', '');
if (!/^[a-f0-9]{32,64}$/.test(deviceId)) { deviceId = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join(''); LS.set('gg_device', deviceId); }
const show = id => ['step-login', 'step-code', 'step-pw'].forEach(s => $('#' + s).hidden = s !== id);
const aErr = t => $('#a-err').textContent = t || '';
async function aStart() {
  aErr(); aLogin = $('#a-login').value.trim();
  try {
    const r = await api('/api/auth/start', { login: aLogin, deviceId });
    if (r.trusted) { const d = await api('/api/auth/device', { login: aLogin, deviceId }); return loggedIn(d.token); }
    $('#a-name').hidden = !r.isNew;
    $('#code-hint').textContent = (r.channel === 'telegram' ? 'Код отправлен в ваш Telegram-бот.' : 'Код выведен в консоль сервера (командный терминал).' + (r.bot ? ` Чтобы получать коды в Telegram, откройте @${r.bot} и нажмите «Поделиться номером».` : '')) + (r.isNew ? ' Аккаунт будет создан.' : '');
    show('step-code'); $('#a-code').focus();
  } catch (e) { aErr(e.message); }
}
async function aVerify() {
  aErr();
  try {
    const r = await api('/api/auth/verify', { login: aLogin, code: $('#a-code').value, name: $('#a-name').value, deviceId });
    if (r.needPassword) { aTemp = r.temp; show('step-pw'); $('#a-pw').focus(); } else loggedIn(r.token);
  } catch (e) { aErr(e.message); }
}
async function aPw() { aErr(); try { const r = await api('/api/auth/password', { temp: aTemp, password: $('#a-pw').value }); loggedIn(r.token); } catch (e) { aErr(e.message); } }
function loggedIn(t) { token = t; LS.set('gg_token', t); if (aLogin) LS.set('gg_login', aLogin); boot(); }
$('#a-start').onclick = aStart; $('#a-verify').onclick = aVerify; $('#a-pwgo').onclick = aPw; $('#a-back').onclick = () => { aErr(); show('step-login'); };
$('#a-login').onkeydown = e => { if (e.key === 'Enter') aStart(); };
$('#a-code').onkeydown = e => { if (e.key === 'Enter') aVerify(); };
$('#a-pw').onkeydown = e => { if (e.key === 'Enter') aPw(); };
function logout() { api('/api/logout').catch(() => {}); LS.set('gg_token', ''); token = ''; location.reload(); }

/* ================= ЗАГРУЗКА ================= */
function boot() {
  if (!token) return;
  socket = io({ auth: { token, deviceId } });
  socket.on('auth:revoked', () => { LS.set('gg_token', ''); LS.set('gg_login', ''); location.reload(); }); // сеанс завершён с другого устройства
  socket.on('connect_error', async err => {
    if (!err || err.message !== 'auth') return; // сервер выключен или нет сети — токен не трогаем, сокет сам переподключится
    socket.close(); LS.set('gg_token', ''); token = '';
    const saved = LS.get('gg_login', '');
    if (saved && !autoTried) { autoTried = true; try { aLogin = saved; const d = await api('/api/auth/device', { login: saved, deviceId }); return loggedIn(d.token); } catch {} }
    $('#auth').hidden = false; $('#app').hidden = true;
  });
  socket.on('connect', async () => {
    try { const r = await emit('init'); me = r.me; chats = r.chats; if (r.stickers) STICKERS = r.stickers; (r.alerts || []).forEach(showLoginAlert); $('#auth').hidden = true; $('#app').hidden = false; renderMe(); renderList(); if (cur) openChat(cur.id, true); } catch (e) { console.error(e); }
  });
  socket.on('chat:update', c => { const i = chats.findIndex(x => x.id === c.id); if (i >= 0) chats[i] = c; else chats.push(c); if (cur && cur.id === c.id) { cur = c; renderHead(); if (!$('#info').hidden) renderInfo(); } renderList(); });
  socket.on('chat:gone', ({ chatId }) => { chats = chats.filter(c => c.id !== chatId); if (cur && cur.id === chatId) closeChat(); renderList(); });
  socket.on('msg:new', ({ chatId, msg }) => {
    if (cur && cur.id === chatId) { msgs.push(msg); renderMsgs(true); if (msg.from !== me.id) emit('chat:open', { chatId }).catch(() => {}); }
    if (msg.from !== me.id && (!cur || cur.id !== chatId || document.hidden)) notify(chatId, msg);
  });
  socket.on('msg:update', ({ chatId, msg }) => { if (cur && cur.id === chatId) { const i = msgs.findIndex(m => m.id === msg.id); if (i >= 0) { msgs[i] = msg; renderMsgs(false); } } });
  socket.on('msg:del', ({ chatId, id }) => { if (cur && cur.id === chatId) { msgs = msgs.filter(m => m.id !== id); renderMsgs(false); } });
  socket.on('typing', ({ chatId, userId }) => { if (!cur || cur.id !== chatId) return; const u = (cur.members || []).find(m => m.id === userId); $('#ch-sub').innerHTML = `<span class="typing">${esc(u ? u.name : 'кто-то')} печатает…</span>`; clearTimeout(typingT[chatId]); typingT[chatId] = setTimeout(renderHead, 2500); });
  socket.on('update:me', u => { me = u; renderMe(); });
  socket.on('login:alert', showLoginAlert);
  socket.on('login:alert:done', ({ id }) => removeAlert(id));
  socket.on('call:incoming', onCallIncoming); socket.on('call:answered', onCallAnswered); socket.on('call:ice', onCallIce);
  socket.on('call:ended', ({ callId, reason }) => { if (call && call.id === callId) endLocal(reason === 'declined' ? 'Звонок отклонён' : reason === 'missed' ? 'Нет ответа' : 'Звонок завершён'); });
  socket.on('call:taken', ({ callId, by }) => { if (call && call.id === callId && call.state === 'ringing' && by !== socket.id) cleanupCall(); });
  socket.on('disconnect', () => { if (call) endLocal('Соединение потеряно'); });
  socket.on('presence', ({ userId, online }) => { chats.forEach(c => c.members.forEach(m => { if (m && m.id === userId) m.online = online; })); renderList(); if (cur) renderHead(); });
}
function notify(chatId, msg) { try { if (Notification.permission === 'granted') { const c = chats.find(x => x.id === chatId); new Notification(c ? chatTitle(c) : 'GitGram', { body: msg.type === 'text' ? msg.text : 'Вложение' }); } } catch {} }
if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission();

/* ================= ХЕЛПЕРЫ ================= */
const initials = n => (n || '?').trim().split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const other = c => c.members.find(m => m && m.id !== me.id) || c.members[0];
const chatTitle = c => c.type === 'saved' ? 'Избранное' : c.type === 'private' ? (other(c) || {}).name || 'Пользователь' : c.title;
const chatColor = c => c.type === 'private' ? (other(c) || {}).color : c.type === 'saved' ? '#5288c1' : c.color;
const frameCls = f => f && f !== 'none' ? 'fav-' + f.slice(-1) : '';
const ava = (txt, color, cls = '', online = false, img = null, frame = '', extra = '') => `<div class="ava ${cls} ${frameCls(frame)} ${extra}" style="background:${color || '#5288c1'}">${img ? `<img src="${esc(img)}" alt="">` : esc(txt)}${online ? '<i class="dot"></i>' : ''}</div>`;
const uAva = (u, cls = '') => ava(initials(u.name), u.color, cls, u.online, u.avatar, u.avatarFrame, u.story ? 'has-story' : '');
const CROWN = '<svg class="crown" viewBox="0 0 24 24" fill="currentColor"><path d="M2.5 7l5 4.5L12 4l4.5 7.5 5-4.5-2 12h-15z"/></svg>';
const crown = u => u && u.verified ? `<span class="crownw" title="Подтверждён">${CROWN}</span>` : '';
const badges = u => u ? `${u.tag ? ` <span class="tagc">${esc(u.tag)}</span>` : ''}${u.activeNft ? ' <span title="' + esc(u.activeNft.name) + '">' + esc(u.activeNft.emoji) + '</span>' : ''}` : '';
const uName = (u, name) => u ? crown(u) + esc(name !== undefined ? name : u.name) + badges(u) : esc(name || '');
const chatAva = (c, cls = '') => c.type === 'private' && other(c) ? uAva(other(c), cls) : ava(c.type === 'saved' ? '🔖' : initials(chatTitle(c)), chatColor(c), cls);
const fmtT = t => new Date(t).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' });
const fmtL = t => { const d = new Date(t), n = new Date(); return d.toDateString() === n.toDateString() ? fmtT(t) : d.toLocaleDateString('ru', { day: 'numeric', month: 'short' }); };
const userById = id => { for (const c of chats) { const u = c.members.find(m => m && m.id === id); if (u) return u; } return null; };

/* ================= СПИСОК ЧАТОВ ================= */
function renderMe() {
  $('#me-ava').outerHTML = uAva(me, 'sm').replace('class="ava', 'id="me-ava" class="ava');
  $('#me-name').innerHTML = uName(me);
  $('#drawer-head').innerHTML = `${uAva(me)}<b>${uName(me)}</b><span class="muted small">@${esc(me.username)}${me.phone ? ' · ' + esc(me.phone) : ''}</span><div class="wallet">⭐ ${me.stars} · 💠 ${me.grams}</div><button class="btn" id="bonus-btn" style="padding:7px">🎁 Бонус</button>`;
  bonusTimer(); applyBg(); applyBrand();
}
function renderList(searchRes) {
  const el = $('#chatlist'); let h = '';
  if (searchRes) {
    if (searchRes.users.length) h += '<div class="sect">Люди</div>' + searchRes.users.map(u => `<div class="item" data-u="${u.id}">${uAva(u)}<div class="meta"><div class="t">${uName(u)}</div><div class="l">@${esc(u.username)}${u.secondaryUsername ? ' · @' + esc(u.secondaryUsername) : ''}</div></div></div>`).join('');
    if (searchRes.chats.length) h += '<div class="sect">Каналы и группы</div>' + searchRes.chats.map(c => `<div class="item" data-j="${c.id}">${chatAva(c)}<div class="meta"><div class="t">${esc(c.title)}</div><div class="l">${c.type === 'channel' ? 'Канал' : 'Группа'} · ${c.members.length} уч.</div></div></div>`).join('');
    if (!h) h = '<div class="sect">Ничего не найдено</div>';
  } else {
    const list = chats.filter(c => filter === 'all' || c.type === filter || (filter === 'private' && c.type === 'saved'))
      .sort((a, b) => ((b.last && b.last.time) || 0) - ((a.last && a.last.time) || 0));
    h = list.map(c => {
      const pre = c.last && c.last.from === me.id ? 'Вы: ' : '';
      return `<div class="item ${cur && cur.id === c.id ? 'active' : ''}" data-c="${c.id}">${chatAva(c)}<div class="meta"><div class="row"><span class="t">${c.type === 'channel' ? '📢 ' : c.type === 'group' ? '👥 ' : ''}${esc(chatTitle(c))}</span><span class="time">${c.last ? fmtL(c.last.time) : ''}</span></div><div class="row"><span class="l">${c.last ? esc(pre + c.last.text) : 'Нет сообщений'}</span>${c.unread ? `<span class="badge">${c.unread}</span>` : ''}</div></div></div>`;
    }).join('') || '<div class="sect">Чатов нет — найдите людей через поиск</div>';
  }
  el.innerHTML = h;
}
$('#chatlist').onclick = async e => {
  const it = e.target.closest('.item'); if (!it) return;
  try {
    if (it.dataset.c) openChat(it.dataset.c);
    else if (it.dataset.u) { const r = await emit('chat:private', { userId: it.dataset.u }); clearSearch(); if (!chats.find(c => c.id === r.chat.id)) chats.push(r.chat); openChat(r.chat.id); }
    else if (it.dataset.j) { const r = await emit('chat:join', { chatId: it.dataset.j }); clearSearch(); if (!chats.find(c => c.id === r.chat.id)) chats.push(r.chat); openChat(r.chat.id); }
  } catch (err) { alert(err.message); }
};
function clearSearch() { $('#search').value = ''; renderList(); }
$('#search').oninput = e => {
  clearTimeout(searchTimer); const q = e.target.value.trim(); if (!q) return renderList();
  searchTimer = setTimeout(async () => { try { renderList(await emit('user:search', { q })); } catch {} }, 250);
};
$('#tabs').onclick = e => { const b = e.target.closest('.tab'); if (!b) return; document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t === b)); filter = b.dataset.f; renderList(); };

/* ================= ЧАТ ================= */
async function openChat(id, keep) {
  const c = chats.find(x => x.id === id); if (!c) return;
  cur = c; document.body.classList.add('in-chat'); if (isMobile()) { if (history.state && history.state.chat) history.replaceState({ chat: 1 }, ''); else history.pushState({ chat: 1 }, ''); }
  replyTo = null; editing = null; $('#replybar').hidden = true; $('#text').value = '';
  $('#empty').hidden = true; $('#chat').hidden = false; { const ch = $('#chat'); ch.classList.remove('chat-enter'); void ch.offsetWidth; ch.classList.add('chat-enter'); } renderHead(); renderList();
  const canWrite = !(c.type === 'channel' && c.owner !== me.id && !(c.admins || []).includes(me.id));
  $('#composer').style.display = canWrite ? '' : 'none';
  try { const r = await emit('chat:open', { chatId: id }); msgs = r.messages; seen = new Set(msgs.map(m => m.id)); renderMsgs(true); } catch (e) { alert(e.message); }
  if (!$('#info').hidden) renderInfo();
  if (!keep) $('#text').focus();
}
function mobBack() { if (history.state && history.state.chat) history.back(); else closeChat(); }
addEventListener('popstate', () => { if (cur && isMobile()) closeChat(); });
function closeChat() { cur = null; document.body.classList.remove('in-chat'); renderList(); $('#chat').hidden = true; $('#empty').hidden = false; $('#info').hidden = true; }
function renderHead() {
  if (!cur) return;
  $('#ch-ava').outerHTML = chatAva(cur).replace('class="ava', 'id="ch-ava" class="ava');
  $('#ch-call').hidden = cur.type !== 'private'; $('#giftbtn').hidden = cur.type !== 'private';
  $('#ch-title').innerHTML = (cur.type === 'private' ? uName(other(cur), chatTitle(cur)) : esc(chatTitle(cur)));
  let sub = '';
  if (cur.type === 'private') { const o = other(cur) || {}; sub = (o.online ? 'в сети' : 'не в сети') + (o.username ? ' · @' + o.username : ''); }
  else if (cur.type === 'saved') sub = 'ваши заметки';
  else sub = (cur.type === 'channel' ? 'канал · ' : '') + cur.members.length + ' участн.' + ' · ' + cur.members.filter(m => m && m.online).length + ' в сети';
  $('#ch-sub').textContent = sub;
}
function renderMsgs(scroll) {
  const box = $('#msgs'); const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  let last = '', h = '';
  const q = ($('#msgs').dataset.q || '').toLowerCase();
  for (const m of msgs) {
    if (q && !(m.text || '').toLowerCase().includes(q)) continue;
    const d = new Date(m.time).toLocaleDateString('ru', { day: 'numeric', month: 'long' });
    if (d !== last) { h += `<div class="day">${d}</div>`; last = d; }
    if (m.type === 'gift') { const f = !seen.has(m.id); seen.add(m.id); h += giftCardHtml(m, f); continue; }
    const own = m.from === me.id, u = userById(m.from) || (own ? me : null);
    const fresh = !seen.has(m.id); seen.add(m.id);
    let body = '';
    if (m.replyTo) { const r = msgs.find(x => x.id === m.replyTo); body += `<div class="quote" data-go="${m.replyTo}"><b>${esc(r ? (userById(r.from) || {}).name || 'Сообщение' : 'Сообщение')}</b>${esc(r ? (r.type === 'text' ? r.text : 'Вложение') : 'удалено')}</div>`; }
    if (m.type === 'image') body += `<img src="${m.data}" alt="">`;
    else if (m.type === 'voice') body += `<audio controls src="${m.data}"></audio>`;
    else if (m.type === 'file') body += `<a href="${m.data}" download="${esc(m.name || 'file')}" style="color:var(--accent)">📎 ${esc(m.name || 'файл')}</a>`;
    if (m.type === 'sticker') body += `<img class="stk" src="${esc(m.text)}" alt="[Стикер]">`;
    else if (m.type === 'call') { const out = m.from === me.id, ttl = m.text === 'ended' ? (out ? 'Исходящий звонок' : 'Входящий звонок') : m.text === 'declined' ? (out ? 'Звонок отклонён' : 'Вы отклонили звонок') : (out ? 'Нет ответа' : 'Пропущенный звонок'); body += `<div class="callmsg ${m.text !== 'ended' ? 'miss' : ''}"><span class="cmi">${ic('call')}</span><div><b>${ttl}</b>${m.dur ? `<small>${fmtDur(m.dur)}</small>` : ''}</div></div>`; }
    else if (m.text) body += `<div class="txt">${linkify(esc(m.text))}</div>`;
    const reacts = Object.entries(m.reactions || {}).map(([e, a]) => `<span class="react ${a.includes(me.id) ? 'mine' : ''}" data-r="${e}">${e} ${a.length}</span>`).join('');
    h += `<div class="msg ${own ? 'own' : ''} ${m.type === 'sticker' ? 'stkmsg' : ''} ${fresh ? 'msg-in' : ''}" data-id="${m.id}">
      ${!own && cur.type !== 'private' && cur.type !== 'channel' ? `<div class="from" style="color:${u ? u.color : '#6ec9cb'}">${u ? uName(u) : 'Пользователь'}</div>` : ''}
      ${body}${reacts ? `<div class="reacts">${reacts}</div>` : ''}
      <div class="ft">${m.edited ? 'изменено · ' : ''}${fmtT(m.time)}</div></div>`;
  }
  box.innerHTML = h;
  if (scroll || atBottom) box.scrollTop = box.scrollHeight;
}
const linkify = s => s.replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener" style="color:var(--accent)">$1</a>');
/* ===== контекстное меню сообщения (ПКМ на компьютере, нажатие на телефоне) ===== */
const ctx = document.createElement('div'); ctx.id = 'ctx'; ctx.hidden = true; $('#stage').appendChild(ctx);
function closeCtx() { ctx.hidden = true; }
function openCtx(msgEl, x, y) {
  const m = msgs.find(v => v.id === msgEl.dataset.id); if (!m || !cur || m.type === 'call') return;
  const own = m.from === me.id, canDel = own || (cur.type !== 'private' && (cur.owner === me.id || (cur.admins || []).includes(me.id)));
  const items = [['reply', 'reply', 'Ответить']];
  if (m.type === 'text') items.push(['copy', 'copy', 'Копировать']);
  if (own && m.type === 'text') items.push(['edit', 'edit', 'Изменить']);
  if (canDel) items.push(['del', 'trash', 'Удалить', 'danger']);
  ctx.innerHTML = `<div class="crx">${REACTIONS.map(e => `<button data-r="${e}">${e}</button>`).join('')}</div>` + items.map(([a, i, t, c]) => `<button class="ci ${c || ''}" data-a="${a}">${ic(i)}<span>${t}</span></button>`).join('');
  ctx.dataset.id = m.id; ctx.hidden = false;
  const st = $('#stage'), sc = st.getBoundingClientRect().width / st.offsetWidth || 1, W = st.offsetWidth, H = st.offsetHeight;
  ctx.style.left = Math.max(8, Math.min(x / sc, W - ctx.offsetWidth - 8)) + 'px'; ctx.style.top = Math.max(8, Math.min(y, H - ctx.offsetHeight - 8)) + 'px';
}
ctx.onclick = async e => {
  const b = e.target.closest('button'); if (!b) return; const id = ctx.dataset.id, m = msgs.find(x => x.id === id); closeCtx(); if (!m) return;
  try {
    if (b.dataset.r) await emit('msg:react', { chatId: cur.id, id, emoji: b.dataset.r });
    else if (b.dataset.a === 'reply') { replyTo = id; editing = null; $('#replytxt').textContent = 'Ответ: ' + (m.type === 'text' ? m.text : 'вложение'); $('#replybar').hidden = false; $('#text').focus(); }
    else if (b.dataset.a === 'copy') { try { await navigator.clipboard.writeText(m.text); } catch { const t = document.createElement('textarea'); t.value = m.text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove(); } }
    else if (b.dataset.a === 'edit') { editing = id; replyTo = null; $('#replytxt').textContent = 'Редактирование'; $('#replybar').hidden = false; $('#text').value = m.text; $('#text').focus(); toggleSend(); }
    else if (b.dataset.a === 'del') { if (confirm('Удалить сообщение?')) await emit('msg:delete', { chatId: cur.id, id }); }
  } catch (err) { alert(err.message); }
};
$('#msgs').addEventListener('contextmenu', e => { const el = e.target.closest('.msg'); if (!el) return; e.preventDefault(); openCtx(el, e.clientX, e.clientY); });
$('#msgs').addEventListener('scroll', closeCtx, { passive: true });
document.addEventListener('click', e => { if (!ctx.hidden && !e.target.closest('#ctx') && !(isMobile() && e.target.closest('.msg'))) closeCtx(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeCtx(); });
$('#msgs').onclick = e => {
  const gb = e.target.closest('[data-gid]'); if (gb) { const gm = msgs.find(x => x.id === gb.dataset.gid); if (gm) openGiftDetails(gm); return; }
  const msgEl = e.target.closest('.msg'); if (!msgEl) return; const id = msgEl.dataset.id;
  const go = e.target.closest('[data-go]'); if (go) { const t = document.querySelector(`.msg[data-id="${go.dataset.go}"]`); if (t) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
  const rc = e.target.closest('.react'); if (rc) { emit('msg:react', { chatId: cur.id, id, emoji: rc.dataset.r }).catch(() => {}); return; }
  if (e.target.closest('a, audio')) return;
  if (isMobile()) openCtx(msgEl, e.clientX, e.clientY);
};
$('#replyx').onclick = () => { replyTo = null; editing = null; $('#replybar').hidden = true; $('#text').value = ''; toggleSend(); };

/* ================= ОТПРАВКА ================= */
function toggleSend() { const has = $('#text').value.trim().length > 0; $('#send').hidden = !has; $('#mic').hidden = has; }
let lastTyping = 0;
$('#text').oninput = () => { toggleSend(); if (cur && Date.now() - lastTyping > 2000) { lastTyping = Date.now(); socket.emit('typing', { chatId: cur.id }); } };
$('#text').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); } if (e.key === 'Escape') $('#replyx').click(); };
$('#send').onclick = sendText;
async function sendText() {
  const text = $('#text').value.trim(); if (!text || !cur) return;
  try {
    if (editing) { await emit('msg:edit', { chatId: cur.id, id: editing, text }); editing = null; }
    else await emit('msg:send', { chatId: cur.id, text, replyTo });
    $('#text').value = ''; replyTo = null; $('#replybar').hidden = true; toggleSend();
  } catch (e) { alert(e.message); }
}
$('#attach').onclick = () => $('#file').click();
$('#file').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !cur) return;
  if (f.size > 4e6) return alert('Файл больше 4 МБ');
  const rd = new FileReader(); rd.onload = () => emit('msg:send', { chatId: cur.id, type: f.type.startsWith('image/') ? 'image' : 'file', data: rd.result, name: f.name, replyTo }).then(() => { replyTo = null; $('#replybar').hidden = true; }).catch(er => alert(er.message)); rd.readAsDataURL(f);
};
// голосовые
let rec, chunks = [];
$('#mic').onclick = async () => {
  if (rec && rec.state === 'recording') { rec.stop(); return; }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ audio: true }); rec = new MediaRecorder(st); chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = () => { st.getTracks().forEach(t => t.stop()); $('#mic').classList.remove('rec'); const b = new Blob(chunks, { type: rec.mimeType }); if (b.size > 4e6) return alert('Слишком длинное'); const rd = new FileReader(); rd.onload = () => emit('msg:send', { chatId: cur.id, type: 'voice', data: rd.result }).catch(er => alert(er.message)); rd.readAsDataURL(b); };
    rec.start(); $('#mic').classList.add('rec');
  } catch { alert('Нет доступа к микрофону'); }
};
// эмодзи и стикеры в одной панели
const EMO = '😀 😂 🥹 😍 😎 🤔 😭 😡 👍 👎 🙏 🔥 ❤️ 💔 🎉 ✨ ❄️ ⛄ 🎁 👀 💯 🤝 🚀 💻'.split(' ');
let pickTab = 'e';
function renderPick() {
  $('#emoji-pop').innerHTML = `<div class="ptabs"><button data-p="e" class="${pickTab === 'e' ? 'active' : ''}">Эмодзи</button><button data-p="s" class="${pickTab === 's' ? 'active' : ''}">Стикеры</button></div>
  <div class="pgrid ${pickTab === 's' ? 'stk-grid' : ''}">${pickTab === 'e' ? EMO.map(e => `<button data-e="${e}">${e}</button>`).join('') : STICKERS.map(n => `<img src="/stickers/${n}.png" data-n="${n}" alt="">`).join('')}</div>`;
}
$('#emoji').onclick = e => { e.stopPropagation(); const pop = $('#emoji-pop'); if (pop.hidden) { renderPick(); pop.hidden = false; } else pop.hidden = true; };
$('#emoji-pop').onclick = e => {
  const t = e.target.closest('[data-p]'); if (t) { pickTab = t.dataset.p; renderPick(); return; }
  const em = e.target.closest('[data-e]'); if (em) { $('#text').value += em.dataset.e; toggleSend(); $('#text').focus(); return; }
  const im = e.target.closest('img'); if (im && cur) { emit('msg:send', { chatId: cur.id, type: 'sticker', text: `/stickers/${im.dataset.n}.png`, replyTo }).then(() => { replyTo = null; $('#replybar').hidden = true; }).catch(er => alert(er.message)); $('#emoji-pop').hidden = true; }
};
document.addEventListener('click', e => { if (!e.target.closest('#emoji-pop') && !e.target.closest('#emoji')) $('#emoji-pop').hidden = true; });
$('#ch-back').onclick = mobBack;
$('#ch-search').onclick = () => { const q = prompt('Поиск по чату (пусто — сбросить):', $('#msgs').dataset.q || ''); if (q === null) return; $('#msgs').dataset.q = q; renderMsgs(true); };
$('#ch-panel').onclick = () => { $('#info').hidden = !$('#info').hidden; if (!$('#info').hidden) renderInfo(); };

/* ================= ПРАВАЯ ПАНЕЛЬ (карточка как в Discord) ================= */
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
function ageText(b) {
  const [y, m, d] = b.split('-').map(Number), n = new Date(); let a = n.getFullYear() - y; if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--;
  const w = a % 10 === 1 && a % 100 !== 11 ? 'год' : ([2, 3, 4].includes(a % 10) && ![12, 13, 14].includes(a % 100) ? 'года' : 'лет');
  return `${d} ${MONTHS[m - 1]} ${y} (${a} ${w})`;
}
const prow = (v, l) => `<div class="prow"><div class="pv">${v}</div><div class="pl">${l}</div></div>`;
function usernameBlock(u) {
  return `<div class="prow"><div class="pv"><span class="ulink">@${esc(u.username)}</span>${u.secondaryUsername ? `<div class="also">а также <span class="ulink">@${esc(u.secondaryUsername)}</span></div>` : ''}</div><div class="pl">Имя пользователя</div>${u.verified ? '<div class="verif">Данный аккаунт верифицирован организацией «МАЖОР».</div>' : ''}</div>`;
}
function profileRows(u, isMe) {
  let h = '';
  if (isMe && u.phone) h += prow(esc(u.phone), 'Телефон');
  if (u.bio) h += prow(esc(u.bio), 'О себе');
  h += usernameBlock(u);
  if (u.birthday) h += prow(ageText(u.birthday), 'День рождения');
  if (!isMe && u.paidPrice) h += prow(`${u.paidPrice} ⭐ за сообщение`, 'Платные сообщения');
  return h;
}
const balanceHtml = () => { const [i, d] = (Number(me.grams) || 0).toFixed(2).split('.'); return `<div class="bal">Баланс: ${ic('gem')}<span class="bn">${Number(i).toLocaleString('ru')}<small>.${d}</small></span><span class="bu">GRAM</span></div>`; };
function tgProfile(u, { isMe, close }) {
  const nfts = u.nfts || [], fr = u.profileFrame && u.profileFrame !== 'none' ? 'fprof-' + u.profileFrame.slice(-1) : '';
  return `<div class="tgprof ${fr}">${close ? '<button class="icon xbtn" id="pf-x" data-ic="x"></button>' : ''}<div class="pav">${uAva(u, 'xl')}</div>
    <h3>${uName(u)}</h3><div class="pst ${u.online ? 'on' : ''}">${u.online ? 'в сети' : 'не в сети'}</div>
    ${!isMe ? '<div class="pacts"><button id="pf-call"><i data-ic="call"></i>Звонок</button><button id="pf-search"><i data-ic="search"></i>Поиск</button><button id="pf-gift"><i data-ic="gift"></i>Подарки</button></div>' : ''}
    ${isMe ? '<div class="pacts"><div class="pcol"><button id="pf-photo"><i data-ic="camera"></i>Установить фото</button></div><div class="pcol"><button id="pf-story"><i data-ic="story"></i>Новая история</button>' + balanceHtml() + '</div><div class="pcol"><button id="pf-edit"><i data-ic="edit"></i>Изменить</button></div></div><input type="file" id="pf-file" accept="image/*" hidden>' : ''}
    <div class="prows">${profileRows(u, isMe)}</div>
    <button class="giftrow"><i data-ic="gift"></i><span class="grow">Подарки</span><span class="cnt">${nfts.length}</span></button>
    <div class="stories"></div>
    ${nfts.length && !isMe ? `<div class="nftrow" style="padding:0 20px 14px">${[...nfts].reverse().map(n => `<span class="nftmini" style="background:${n.bg}" title="${esc(n.name)}">${esc(n.emoji)}</span>`).join('')}</div>` : ''}</div>`;
}
function openProfileEdit() {
  modal(`<div class="m-head"><button class="icon" id="pe-back" title="Назад" data-ic="back"></button><span style="margin-left:8px">Изменить профиль</span><button class="icon" id="mx" data-ic="x"></button></div><div class="m-pane solo" id="pe-pane"></div>`, true);
  $('#mx').onclick = closeModal; $('#pe-back').onclick = openProfile;
  paneProfile($('#pe-pane'));
}
/* ================= ИСТОРИИ ================= */
const STORY_BG = ['linear-gradient(135deg,#667eea,#764ba2)', 'linear-gradient(135deg,#f093fb,#f5576c)', 'linear-gradient(135deg,#4facfe,#00a8e8)', 'linear-gradient(135deg,#43e97b,#12a58a)', 'linear-gradient(135deg,#fa709a,#f7b733)', 'linear-gradient(135deg,#232526,#4a4f55)', 'linear-gradient(135deg,#ff9966,#ff5e62)', 'linear-gradient(135deg,#11998e,#6fd35a)'];
const ago = t => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'только что' : m < 60 ? m + ' мин назад' : Math.floor(m / 60) + ' ч назад'; };
function fitImage(file, max = 1080) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url); let k = Math.min(1, max / Math.max(img.width, img.height)), q = 0.8, out;
      for (let n = 0; n < 5; n++) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); out = c.toDataURL('image/jpeg', q); if (out.length <= 850000) break; k *= 0.8; q = Math.max(0.5, q - 0.1); }
      out.length <= 850000 ? resolve(out) : reject(new Error('Картинка слишком большая'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не удалось прочитать картинку')); }; img.src = url;
  });
}
function openStoryCreate() {
  const st = { kind: 'text', bg: 0, data: null };
  modal(`<div class="m-head"><button class="icon" id="sc-back" title="Назад" data-ic="back"></button><span style="margin-left:8px">Новая история</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-pane solo"><div class="scprev" id="sc-prev"></div>
  <div class="rowx" style="gap:8px"><button class="btn ghost" id="sc-photo" style="flex:1">${ic('camera')}Фото</button><button class="btn ghost" id="sc-text" style="flex:1">Aa Текст</button></div><input type="file" id="sc-file" accept="image/*" hidden>
  <div class="colors" id="sc-bgs">${STORY_BG.map((g, i) => `<button data-i="${i}" style="background:${g}" class="${i === 0 ? 'sel' : ''}"></button>`).join('')}</div>
  <input id="sc-txt" maxlength="200" placeholder="Текст истории…" autocomplete="off"><div class="err" id="sc-err"></div><button class="btn" id="sc-pub">Опубликовать</button></div>`, true);
  $('#mx').onclick = closeModal; $('#sc-back').onclick = openProfile;
  const draw = () => {
    const p = $('#sc-prev'), t = esc($('#sc-txt').value);
    if (st.kind === 'image' && st.data) { p.style.background = '#000'; p.innerHTML = `<img src="${st.data}" alt=""><div class="svtext">${t}</div>`; }
    else { p.style.background = STORY_BG[st.bg]; p.innerHTML = `<div class="svtext big">${t || '<span style="opacity:.6">Текст истории</span>'}</div>`; }
    $('#sc-bgs').style.display = st.kind === 'text' ? '' : 'none';
  };
  $('#sc-photo').onclick = () => $('#sc-file').click();
  $('#sc-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { st.data = await fitImage(f); st.kind = 'image'; $('#sc-err').textContent = ''; draw(); } catch (er) { $('#sc-err').textContent = er.message; } };
  $('#sc-text').onclick = () => { st.kind = 'text'; draw(); };
  $('#sc-bgs').onclick = e => { const b = e.target.closest('button'); if (!b) return; st.bg = +b.dataset.i; document.querySelectorAll('#sc-bgs button').forEach(x => x.classList.toggle('sel', x === b)); draw(); };
  $('#sc-txt').oninput = draw;
  $('#sc-pub').onclick = async () => {
    try { const r = await emit('story:create', { kind: st.kind, text: $('#sc-txt').value, bg: st.bg, data: st.kind === 'image' ? st.data : null }); me = r.me; renderMe(); openProfile(); }
    catch (er) { $('#sc-err').textContent = er.message; }
  };
  draw();
}
async function fillStories(box, u, isMe) {
  if (!box) return;
  try {
    const { stories } = await emit('story:list', { userId: u.id }); if (!box.isConnected) return;
    if (!stories.length) { box.innerHTML = isMe ? '<div class="stempty">Здесь будут показаны Ваши истории.</div>' : ''; return; }
    box.innerHTML = `<div class="sthead">Истории · ${stories.length}</div><div class="strow">${stories.map((s, i) => `<button class="sth" data-i="${i}" style="background:${s.kind === 'text' ? STORY_BG[s.bg] || STORY_BG[0] : '#000'}">${s.kind === 'image' ? `<img src="${esc(s.data)}" alt="">` : ''}${s.text ? `<span>${esc(s.text)}</span>` : ''}</button>`).join('')}</div>`;
    box.querySelectorAll('.sth').forEach(b => b.onclick = () => openStoryViewer(stories, +b.dataset.i, u, isMe));
    const av = box.closest('.tgprof') && box.closest('.tgprof').querySelector('.pav .has-story'); if (av) { av.style.cursor = 'pointer'; av.onclick = () => openStoryViewer(stories, 0, u, isMe); }
  } catch { box.innerHTML = ''; }
}
const sv = document.createElement('div'); sv.id = 'sv'; sv.hidden = true; $('#stage').appendChild(sv);
let svS = null, svT = null;
function closeStoryViewer() { clearTimeout(svT); sv.hidden = true; sv.innerHTML = ''; svS = null; }
function openStoryViewer(list, i, u, isMe) { if (!list.length) return; svS = { list, i, u, isMe }; sv.hidden = false; renderStory(); }
function renderStory() {
  clearTimeout(svT); const { list, i, u, isMe } = svS, s = list[i];
  sv.innerHTML = `<div class="svbox"><div class="svbars">${list.map((_, k) => `<span class="${k < i ? 'done' : k === i ? 'run' : ''}"><i></i></span>`).join('')}</div>
  <div class="svhead">${uAva(u, 'sm')}<div><b>${uName(u)}</b><small>${ago(s.time)}</small></div><span class="grow"></span>${isMe ? `<button class="icon" id="sv-del" title="Удалить">${ic('trash')}</button>` : ''}<button class="icon" id="sv-x" title="Закрыть">${ic('x')}</button></div>
  <div class="svbody" style="${s.kind === 'text' ? `background:${STORY_BG[s.bg] || STORY_BG[0]}` : ''}">${s.kind === 'image' ? `<img src="${esc(s.data)}" alt="">` : ''}${s.text ? `<div class="svtext ${s.kind === 'text' ? 'big' : ''}">${esc(s.text)}</div>` : ''}</div>
  <button class="svnav l" id="sv-prev" aria-label="Назад"></button><button class="svnav r" id="sv-next" aria-label="Дальше"></button></div>`;
  const next = () => { if (svS.i < list.length - 1) { svS.i++; renderStory(); } else closeStoryViewer(); };
  $('#sv-x').onclick = closeStoryViewer; $('#sv-next').onclick = next;
  $('#sv-prev').onclick = () => { if (svS.i > 0) { svS.i--; renderStory(); } else renderStory(); };
  const del = $('#sv-del'); if (del) del.onclick = async () => {
    clearTimeout(svT); if (!confirm('Удалить историю?')) { svT = setTimeout(next, 5000); return; }
    try { const r = await emit('story:delete', { id: s.id }); me = r.me; renderMe(); list.splice(svS.i, 1); if (!list.length) { closeStoryViewer(); if (!$('#modal-bg').hidden) openProfile(); return; } if (svS.i >= list.length) svS.i = list.length - 1; renderStory(); } catch (e) { alert(e.message); }
  };
  svT = setTimeout(next, 5000);
}
document.addEventListener('keydown', e => { if (!svS) return; if (e.key === 'Escape') closeStoryViewer(); else if (e.key === 'ArrowRight') $('#sv-next').click(); else if (e.key === 'ArrowLeft') $('#sv-prev').click(); });
function openMyGifts() {
  const list = [...(me.nfts || [])].reverse();
  modal(`<div class="m-head"><button class="icon" id="mg-back" data-ic="back" title="Назад"></button><span style="margin-left:8px">Мои подарки · ${list.length}</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-pane solo"><div class="nftgrid" id="mg">${list.length ? list.map(n => `<div class="nftc" data-r="${esc(n.rarity || '')}" data-sel="${n.uniqueId}" ${me.activeNft && me.activeNft.uniqueId === n.uniqueId ? 'data-active="1"' : ''} style="background:${n.bg}"><div class="e">${esc(n.emoji)}</div><div class="n">${esc(n.name)}</div><div class="r">${esc(n.rarity || '')}</div></div>`).join('') : '<span class="muted">Подарков пока нет</span>'}</div>
  ${balanceHtml()}<button class="btn" id="mg-shop">Магазин подарков</button></div>`, true);
  $('#mx').onclick = closeModal; $('#mg-back').onclick = openProfile; $('#mg-shop').onclick = () => openSettings('gifts');
  $('#mg').onclick = async e => { const c = e.target.closest('[data-sel]'); if (!c) return; try { const r = await emit('nft:select', { uniqueId: c.dataset.sel }); me = r.me; renderMe(); openMyGifts(); } catch (er) { alert(er.message); } };
}
function showGifts(u) {
  const list = [...(u.nfts || [])].reverse();
  modal(`<div class="m-head"><span>Подарки · ${esc(u.name)}</span><button class="icon" id="mx" data-ic="x"></button></div><div class="m-pane solo"><div class="nftgrid">${list.length ? list.map(n => `<div class="nftc" style="background:${n.bg}"><div class="e">${esc(n.emoji)}</div><div class="n">${esc(n.name)}</div><div class="r">${esc(n.rarity || '')}</div></div>`).join('') : '<span class="muted">Подарков пока нет</span>'}</div></div>`, true);
  $('#mx').onclick = closeModal;
}
function openProfile() {
  modal(`<div class="m-scroll">${tgProfile(me, { isMe: true, close: true })}</div>`, true);
  $('#pf-x').onclick = closeModal;
  $('#pf-story').onclick = openStoryCreate;
  $('#modal .giftrow').onclick = openMyGifts;
  fillStories($('#modal .stories'), me, true);
  $('#pf-edit').onclick = openProfileEdit;
  $('#pf-photo').onclick = () => $('#pf-file').click();
  $('#pf-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await emit('profile:update', { avatar: await resizeImage(f) }); me = r.me; renderMe(); openProfile(); } catch (er) { alert(er.message); } };
}
function renderInfo() {
  if (!cur) return; const media = { image: 0, voice: 0, file: 0, link: 0 };
  msgs.forEach(m => { if (media[m.type] !== undefined) media[m.type]++; if (m.type === 'text' && /https?:\/\//.test(m.text)) media.link++; });
  const o = cur.type === 'private' ? other(cur) : null;
  let h;
  if (o) h = tgProfile(o, { isMe: false });
  else h = `<div class="pcard"><div class="banner" style="background:#2b5278"></div><div class="body">${chatAva(cur, 'xl')}<h3>${esc(chatTitle(cur))}</h3>${cur.type !== 'saved' ? `<div class="muted">${cur.type === 'channel' ? 'Канал' : 'Группа'} · ${cur.members.length} участн.${cur.username ? ' · @' + esc(cur.username) : ''}</div>` : ''}</div></div>`;
  h += `<div class="stats"><div><span>🖼</span>${media.image} фото</div><div><span>🎤</span>${media.voice} голосовых</div><div><span>📎</span>${media.file} файлов</div><div><span>🔗</span>${media.link} ссылок</div></div>`;
  if (cur.type === 'group' || cur.type === 'channel') {
    h += `<div class="sect">${cur.members.length} участников</div>` + cur.members.filter(Boolean).map(m => `<div class="item" data-u="${m.id}">${uAva(m, 'sm')}<div class="meta"><div class="t">${uName(m)}${m.id === cur.owner ? ' 👑' : ''}</div><div class="l">${m.online ? 'в сети' : 'не в сети'}</div></div></div>`).join('');
    h += `<div style="padding:12px"><button class="btn danger" style="width:100%" id="leave">Покинуть</button></div>`;
  }
  $('#info').innerHTML = '<button class="icon mob-only minfo-x" id="info-x" title="Назад" data-ic="back"></button>' + h;
  $('#info-x').onclick = () => { $('#info').hidden = true; };
  hydrate($('#info'));
  if (o) fillStories($('#info .stories'), o, false);
  if (o && $('#pf-call')) { $('#pf-call').onclick = () => startCall(o.id); $('#pf-search').onclick = () => $('#ch-search').click(); $('#pf-gift').onclick = () => showGifts(o); }
  const gr = $('#info .giftrow'); if (gr && o) gr.onclick = () => showGifts(o);
  const lv = $('#leave'); if (lv) lv.onclick = () => confirm('Покинуть чат?') && emit('chat:leave', { chatId: cur.id }).catch(e => alert(e.message));
}
$('#info').onclick = async e => { const it = e.target.closest('.item[data-u]'); if (!it || it.dataset.u === me.id) return; try { const r = await emit('chat:private', { userId: it.dataset.u }); if (!chats.find(c => c.id === r.chat.id)) chats.push(r.chat); openChat(r.chat.id); } catch {} };

/* ================= МЕНЮ ================= */
const drawer = $('#drawer');
const openDrawer = o => {
  const bg = $('#drawer-bg'); drawer.classList.toggle('drawer-closed', !o);
  if (o) { bg.hidden = false; requestAnimationFrame(() => bg.classList.add('on')); } else { bg.classList.remove('on'); setTimeout(() => { if (!bg.classList.contains('on')) bg.hidden = true; }, 260); }
};
$('#burger').onclick = () => openDrawer(true); $('#drawer-bg').onclick = () => openDrawer(false);
drawer.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (a === 'theme') { LS.set('gg_dark', !LS.get('gg_dark', true)); applyTheme(); return; }
  openDrawer(false);
  if (a === 'profile') openProfile(); else if (a === 'settings') openSettings(isMobile() ? null : 'look');
  else if (a === 'saved') openChat('s_' + me.id);
  else if (a === 'group' || a === 'channel') newChatModal(a);
  else if (a === 'logout') logout();
};

/* ================= МОДАЛКИ ================= */
function modal(html, small) { const bg = $('#modal-bg'); bg.classList.remove('closing'); $('#modal').className = small ? 'small' : ''; $('#modal').innerHTML = html; bg.hidden = false; hydrate($('#modal')); }
const closeModal = () => { const bg = $('#modal-bg'); if (bg.hidden || bg.classList.contains('closing')) return; bg.classList.add('closing'); setTimeout(() => { if (bg.classList.contains('closing')) { bg.hidden = true; bg.classList.remove('closing'); } }, 170); };
$('#modal-bg').onmousedown = e => { if (e.target.id === 'modal-bg') closeModal(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function newChatModal(type) {
  modal(`<div class="m-head"><span>${type === 'group' ? 'Новая группа' : 'Новый канал'}</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-pane solo"><div class="field"><label>Название</label><input id="nc-t" maxlength="60"></div>
  ${type === 'group' ? '<div class="field"><label>Участники (юзернеймы через запятую)</label><input id="nc-m" placeholder="@ivan, @anna"></div>' : ''}
  <label class="rowx"><span>Публичный (можно найти через поиск)</span><input type="checkbox" id="nc-p" checked style="width:auto"></label>
  <div class="err" id="nc-e"></div><button class="btn" id="nc-go">Создать</button></div>`, true);
  $('#mx').onclick = closeModal;
  $('#nc-go').onclick = async () => {
    try { const members = type === 'group' ? $('#nc-m').value.split(',').map(s => s.trim()).filter(Boolean) : []; const r = await emit('chat:create', { type, title: $('#nc-t').value, members, public: $('#nc-p').checked }); closeModal(); if (!chats.find(c => c.id === r.chat.id)) chats.push(r.chat); openChat(r.chat.id); }
    catch (e) { $('#nc-e').textContent = e.message; }
  };
}

/* ================= НАСТРОЙКИ ================= */
const PALETTE = ['#e17076', '#faa774', '#a695e7', '#7bc862', '#6ec9cb', '#65aadd', '#ee7aae', '#9a6a12', '#2b5278', '#5865f2', '#f0b132', '#23a559'];
const SET_TABS = [['look', 'palette', 'Оформление'], ['screen', 'monitor', 'Экран'], ['snow', 'snow', 'Снег'], ['security', 'shield', 'Безопасность'], ['devices', 'phone', 'Устройства'], ['plus', 'gem', 'GitPlus'], ['gifts', 'gift', 'Подарки и NFT']];
const settingsPane = tab => ({ screen: paneScreen, devices: paneDevices, plus: panePlus, gifts: paneGifts, security: paneSecurity, snow: paneSnow, look: paneLook })[tab];
function openSettings(tab) {
  if (isMobile()) return openSettingsMobile(tab);
  tab = tab || 'look';
  modal(`<div class="m-head"><span>Настройки</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-body"><div class="m-tabs">${SET_TABS.map(([k, i, t]) => `<button data-t="${k}" class="${k === tab ? 'active' : ''}"><i data-ic="${i}"></i>${t}</button>`).join('')}</div><div class="m-pane" id="pane"></div></div>`);
  $('#mx').onclick = closeModal;
  document.querySelector('.m-tabs').onclick = e => { const b = e.target.closest('button'); if (b) openSettings(b.dataset.t); };
  settingsPane(tab)($('#pane'));
}
// телефон: сначала список разделов, внутри раздела — только его содержимое и кнопка «назад»
function openSettingsMobile(tab) {
  if (!tab) {
    modal(`<div class="m-head"><span>Настройки</span><button class="icon" id="mx" data-ic="x"></button></div>
    <div class="m-pane solo"><div class="smenu">${SET_TABS.map(([k, i, t]) => `<button class="srow" data-t="${k}"><i data-ic="${i}"></i><span>${t}</span><i data-ic="chev"></i></button>`).join('')}</div></div>`);
    $('#mx').onclick = closeModal;
    $('.smenu').onclick = e => { const b = e.target.closest('.srow'); if (b) openSettingsMobile(b.dataset.t); };
    return;
  }
  const t = SET_TABS.find(x => x[0] === tab) || SET_TABS[0];
  modal(`<div class="m-head"><button class="icon" id="sb" data-ic="back" title="Назад в настройки"></button><span style="margin-left:8px">${t[2]}</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-pane solo" id="pane"></div>`);
  $('#mx').onclick = closeModal; $('#sb').onclick = () => openSettingsMobile(null);
  settingsPane(t[0])($('#pane'));
}
const colorBtns = (sel) => PALETTE.map(c => `<button data-c="${c}" style="background:${c}" class="${c.toLowerCase() === (sel || '').toLowerCase() ? 'sel' : ''}"></button>`).join('');
function paneProfile(p) {
  let color = me.color, banner = me.banner;
  p.innerHTML = `<div class="pcard" style="margin:0"><div class="banner" id="pv-b" style="background:${banner}"></div><div class="body"><div id="pv-a">${ava(initials(me.name), color, 'xl', false, me.avatar, me.avatarFrame)}</div><h3 id="pv-n">${esc(me.name)}</h3><div class="muted">@${esc(me.username)}</div></div></div>
 <div class="rowx"><button class="btn ghost" id="av-up">📷 Загрузить фото</button>${me.avatar ? '<button class="btn ghost" id="av-rm">Убрать фото</button>' : ''}<input type="file" id="av-file" accept="image/*" hidden></div>
  <div class="field"><label>Имя</label><input id="s-name" value="${esc(me.name)}" maxlength="40"></div>
  <div class="field"><label>Юзернейм</label><input id="s-user" value="${esc(me.username)}"></div>
 <div class="field"><label>День рождения</label><input id="s-bd" type="date" value="${esc(me.birthday || '')}" max="${new Date().toISOString().slice(0, 10)}"></div>
  <div class="field"><label>О себе</label><input id="s-bio" value="${esc(me.bio)}" maxlength="200"></div>
  <div class="field"><label>Цвет аватара</label><div class="colors" id="c-a">${colorBtns(color)}</div></div>
  <div class="field"><label>Цвет баннера</label><div class="colors" id="c-b">${colorBtns(banner)}</div></div>
  <div class="err" id="s-e"></div><div class="ok" id="s-ok"></div><button class="btn" id="s-save">Сохранить</button>`;
  const pick = (id, fn) => $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; document.querySelectorAll(id + ' button').forEach(x => x.classList.toggle('sel', x === b)); fn(b.dataset.c); };
  pick('#c-a', c => { color = c; $('#pv-a').innerHTML = ava(initials($('#s-name').value), color, 'xl', false, me.avatar, me.avatarFrame); });
  pick('#c-b', c => { banner = c; $('#pv-b').style.background = c; });
  $('#s-name').oninput = e => { $('#pv-n').textContent = e.target.value; $('#pv-a').innerHTML = ava(initials(e.target.value), color, 'xl', false, me.avatar, me.avatarFrame); };
  $('#av-up').onclick = () => $('#av-file').click();
  $('#av-file').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const r = await emit('profile:update', { avatar: await resizeImage(f) }); me = r.me; renderMe(); openProfileEdit(); } catch (er) { $('#s-e').textContent = er.message; } };
  if ($('#av-rm')) $('#av-rm').onclick = async () => { const r = await emit('profile:update', { removeAvatar: true }); me = r.me; renderMe(); openProfileEdit(); };
  $('#s-save').onclick = async () => {
    try { const r = await emit('profile:update', { name: $('#s-name').value, username: $('#s-user').value, bio: $('#s-bio').value, birthday: $('#s-bd').value, color, banner }); me = r.me; renderMe(); $('#s-e').textContent = ''; $('#s-ok').textContent = 'Сохранено ✓'; }
    catch (e) { $('#s-ok').textContent = ''; $('#s-e').textContent = e.message; }
  };
}
function paneSecurity(p) {
  p.innerHTML = `<div class="field"><label>Облачный пароль ${me.hasPassword ? '(включён)' : '(выключен)'}</label>
    <p class="muted small" style="margin-bottom:8px">Будет запрашиваться при каждом входе после ввода кода. Оставьте новый пароль пустым, чтобы отключить.</p>
    ${me.hasPassword ? '<input id="pw-cur" type="password" placeholder="Текущий пароль" style="margin-bottom:8px">' : ''}
    <input id="pw-new" type="password" placeholder="Новый пароль (от 4 символов)"></div>
  <div class="err" id="pw-e"></div><div class="ok" id="pw-ok"></div><button class="btn" id="pw-save">${me.hasPassword ? 'Изменить / отключить' : 'Установить пароль'}</button>
  <hr style="border:0;border-top:1px solid var(--line);width:100%">
  <div class="field"><label>Telegram-бот для кодов входа ${me.tgLinked ? '(привязан)' : '(не привязан)'}</label>
    <p class="muted small" id="tg-hint" style="margin-bottom:8px">${me.tgLinked ? 'Коды входа приходят в ваш Telegram-бот.' : 'Без привязки коды выводятся в консоль сервера.'}</p></div>
  <button class="btn ghost" id="tg-btn">${me.tgLinked ? 'Отвязать бота' : 'Получить код привязки'}</button>`;
  $('#pw-save').onclick = async () => {
    try { const r = await api('/api/me/password', { current: $('#pw-cur') ? $('#pw-cur').value : '', next: $('#pw-new').value }); me.hasPassword = r.hasPassword; openSettings('security'); setTimeout(() => $('#pw-ok').textContent = r.hasPassword ? 'Облачный пароль установлен ✓' : 'Облачный пароль отключён ✓', 0); }
    catch (e) { $('#pw-e').textContent = e.message; }
  };
  $('#tg-btn').onclick = async () => {
    try {
      if (me.tgLinked) { await api('/api/me/unlink'); me.tgLinked = false; return openSettings('security'); }
      const r = await api('/api/me/linkcode'); $('#tg-hint').innerHTML = `Откройте бота <b>@${esc(r.bot || 'ваш_бот')}</b> в Telegram и отправьте ему:<br><code style="user-select:all">/link ${esc(r.code)}</code>`;
    } catch (e) { $('#tg-hint').textContent = e.message; }
  };
}
function paneSnow(p) {
  p.innerHTML = `<label class="rowx"><span>Падающий снег</span><input type="checkbox" id="sn-on" style="width:auto" ${snowCfg.on ? 'checked' : ''}></label>
  <div class="field"><label>Размер снежинок</label><div class="rowx"><input type="range" id="sn-size" min="1" max="12" value="${snowCfg.size}"><span class="val" id="v-size">${snowCfg.size}</span></div></div>
  <div class="field"><label>Скорость</label><div class="rowx"><input type="range" id="sn-speed" min="1" max="15" value="${snowCfg.speed}"><span class="val" id="v-speed">${snowCfg.speed}</span></div></div>
  <div class="field"><label>Количество</label><div class="rowx"><input type="range" id="sn-count" min="10" max="400" step="10" value="${snowCfg.count}"><span class="val" id="v-count">${snowCfg.count}</span></div></div>`;
  $('#sn-on').onchange = e => { snowCfg.on = e.target.checked; saveSnow(); };
  [['size', 'size'], ['speed', 'speed'], ['count', 'count']].forEach(([k]) => $('#sn-' + k).oninput = e => { snowCfg[k] = +e.target.value; $('#v-' + k).textContent = e.target.value; saveSnow(); });
}
async function paneDevices(p) {
  p.innerHTML = '<div class="muted">Загрузка…</div>';
  try {
    const { devices } = await emit('devices:list');
    const ICON = { computer: '💻', phone: '📱', tablet: '📟' }, NAME = { computer: 'Компьютер', phone: 'Телефон', tablet: 'Планшет' };
    const fmt = t => new Date(t).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    p.innerHTML = devices.map(d => `<div class="dev"><div class="dic">${ICON[d.type] || '💻'}</div><div class="dmeta"><div><b>${d.os || d.browser ? NAME[d.type] || 'Устройство' : 'Устройство'}</b>${d.os ? ' · ' + esc(d.os) : ''}${d.browser ? ' · ' + esc(d.browser) : ''}</div><div class="muted small">📍 ${esc(d.loc || 'Определяется…')}${d.ip ? ' · ' + esc(d.ip) : ''}</div><div class="small" style="${d.current ? 'color:#3fc76b' : 'color:var(--muted)'}">${d.current ? 'Это устройство · в сети' : 'Был(а) в сети: ' + fmt(d.last)}</div></div>${d.current ? '' : `<button class="btn ghost" data-rm="${d.id}" style="padding:7px 12px">Завершить</button>`}</div>`).join('')
      + (devices.length > 1 ? '<button class="btn danger" id="dev-all">Завершить все остальные сеансы</button>' : '') + '<p class="muted small">Местоположение определяется приблизительно по IP-адресу.</p>';
    p.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (!confirm('Завершить сеанс на этом устройстве?')) return; try { await emit('devices:remove', { id: b.dataset.rm }); paneDevices(p); } catch (e) { alert(e.message); } });
    const all = $('#dev-all'); if (all) all.onclick = async () => { if (!confirm('Завершить все сеансы, кроме этого?')) return; try { await emit('devices:removeOthers'); paneDevices(p); } catch (e) { alert(e.message); } };
  } catch (e) { p.innerHTML = '<div class="err">' + esc(e.message) + '</div>'; }
}
function paneScreen(p) {
  const cur = LS.get('gg_screen', 'standard'), opts = [['standard', 'Стандарт 16:9', 'Интерфейс подстраивается под окно, без искажений'], ['4/3', 'Растяг 4:3', 'Формат 4:3 (на телефоне вертикально — 3:4), растянутый на весь экран'], ['5/4', 'Меньший растяг 5:4', 'Формат 5:4 (на телефоне вертикально — 4:5), растянутый на весь экран']];
  const ui = LS.get('gg_ui', 'auto');
  p.innerHTML = `<div class="field"><label>Интерфейс</label><select id="ui-mode" style="width:100%;padding:10px;border-radius:10px;background:var(--panel);color:var(--text);border:0">${[['auto', 'Авто (по размеру окна)'], ['desktop', 'Компьютер'], ['phone', 'Телефон']].map(([k, t]) => `<option value="${k}" ${k === ui ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <div class="field"><label>Разрешение экрана</label><div class="opts" id="scr">${opts.map(([k, t, d]) => `<button data-k="${k}" class="opt ${k === cur ? 'sel' : ''}"><b>${t}</b><span class="muted small">${d}</span></button>`).join('')}</div></div>`;
  $('#ui-mode').onchange = e => { LS.set('gg_ui', e.target.value); applyMobile(); };
  $('#scr').onclick = e => { const b = e.target.closest('button'); if (!b) return; LS.set('gg_screen', b.dataset.k); applyScreen(); paneScreen(p); };
}
function paneLook(p) {
  const sel = (id, opts, v) => `<select id="${id}" style="width:100%;padding:10px;border-radius:10px;background:var(--panel);color:var(--text);border:0">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  const PAL = ['#5288c1', '#e17076', '#a695e7', '#7bc862', '#6ec9cb', '#faa774', '#ee7aae', '#5865f2', '#f0b132', '#23a559', '#9b59b6', '#95a5a6'], curCol = LS.get('gg_color', '');
  p.innerHTML = `<div class="field"><label>Цвет мессенджера</label><div class="colors" id="pal">${PAL.map(c => `<button data-c="${c}" style="background:${c}" class="${c.toLowerCase() === curCol.toLowerCase() ? 'sel' : ''}" title="${c}"></button>`).join('')}</div>
    <div class="rowx" style="margin-top:10px"><span class="muted small">Свой цвет:</span><input type="color" id="lk-col" value="${curCol || '#5288c1'}" style="width:60px;height:36px;padding:2px;cursor:pointer"><button class="btn ghost" id="lk-reset" style="margin-left:auto;padding:8px 14px">Сбросить</button></div></div>
  <div class="field"><label>Название мессенджера (слева вверху)</label>${sel('lk-brand', [['default', 'Стандартное — GitGram'], ['nick', 'Мой ник — ' + (me ? me.name : '')]], LS.get('gg_brand', 'default'))}</div>
  <label class="rowx"><span>Ночной режим</span><input type="checkbox" id="lk-dark" style="width:auto" ${LS.get('gg_dark', true) ? 'checked' : ''}></label>
  <label class="rowx"><span>Компактный режим</span><input type="checkbox" id="lk-compact" style="width:auto" ${LS.get('gg_compact', false) ? 'checked' : ''}></label>
  <div class="field"><label>Стиль интерфейса</label>${sel('lk-theme', [['telegram', 'Telegram'], ['discord', 'Discord']], LS.get('gg_theme', 'telegram'))}</div>
  <div class="field"><label>Шрифт</label>${sel('lk-font', [['standard', 'Стандартный'], ['minecraft', 'Minecraft (пиксельный)'], ['serif', 'Классический'], ['mono', 'Моноширинный']], LS.get('gg_font', 'standard'))}</div>`;
  $('#lk-dark').onchange = e => { LS.set('gg_dark', e.target.checked); applyTheme(); };
  $('#lk-brand').onchange = e => { LS.set('gg_brand', e.target.value); applyBrand(); };
  $('#lk-compact').onchange = e => { LS.set('gg_compact', e.target.checked); applyTheme(); };
  $('#lk-theme').onchange = e => { LS.set('gg_theme', e.target.value); applyTheme(); };
  $('#lk-font').onchange = e => { LS.set('gg_font', e.target.value); applyTheme(); };
  $('#pal').onclick = e => { const b = e.target.closest('button'); if (!b) return; LS.set('gg_color', b.dataset.c); applyTheme(); paneLook(p); };
  $('#lk-col').oninput = e => { LS.set('gg_color', e.target.value); applyTheme(); document.querySelectorAll('#pal button').forEach(x => x.classList.remove('sel')); };
  $('#lk-reset').onclick = () => { LS.set('gg_color', ''); applyTheme(); paneLook(p); };
}


/* ================= ПРЕДУПРЕЖДЕНИЕ О ВХОДЕ С НОВОГО УСТРОЙСТВА ================= */
const alertsBox = document.createElement('div'); alertsBox.id = 'alerts'; $('#stage').appendChild(alertsBox);
function removeAlert(id, force) { const el = alertsBox.querySelector(`[data-id="${id}"]`); if (!el || (el.dataset.keep && !force)) return; el.classList.add('out'); setTimeout(() => el.remove(), 260); }
function showLoginAlert(a) {
  if (alertsBox.querySelector(`[data-id="${a.id}"]`)) return;
  const el = document.createElement('div'); el.className = 'la'; el.dataset.id = a.id;
  el.innerHTML = `<b>Кто-то получил доступ к Вашим чатам!</b><div class="lat">Обнаружен вход в Ваш аккаунт с ${esc(a.name)}${a.loc ? ', ' + esc(a.loc) : ''}. Это были Вы?</div><div class="la-btns"><button class="yes">Да, это я</button><button class="no">Нет, не я!</button></div>`;
  alertsBox.appendChild(el);
  el.querySelector('.yes').onclick = async () => { try { await emit('login:answer', { id: a.id, yes: true }); } catch {} removeAlert(a.id, true); };
  el.querySelector('.no').onclick = async () => {
    el.dataset.keep = '1';
    try {
      const r = await emit('login:answer', { id: a.id, yes: false });
      el.innerHTML = `<b>Устройство отключено</b><div class="lat">Сеанс на этом устройстве завершён.${r.hasPassword ? '' : ' Рекомендуем включить облачный пароль.'}</div><div class="la-btns">${r.hasPassword ? '' : '<button class="yes" id="la-sec">Включить пароль</button>'}<button class="yes" id="la-ok">Хорошо</button></div>`;
      el.querySelector('#la-ok').onclick = () => removeAlert(a.id, true);
      const sec = el.querySelector('#la-sec'); if (sec) sec.onclick = () => { removeAlert(a.id, true); openSettings('security'); };
    } catch (e) { delete el.dataset.keep; alert(e.message); }
  };
}

/* ================= МЕНЮ «⋮» В ШАПКЕ ЧАТА ================= */
const hmenu = document.createElement('div'); hmenu.id = 'hmenu'; hmenu.hidden = true; $('#stage').appendChild(hmenu);
$('#giftbtn').onclick = openGiftPicker;
$('#ch-call').onclick = () => { const o = cur && other(cur); if (o && cur.type === 'private') startCall(o.id); };
$('#ch-more').onclick = e => {
  e.stopPropagation(); if (!hmenu.hidden) { hmenu.hidden = true; return; } if (!cur) return;
  const items = []; if (cur.type === 'private') items.push(['call', 'call', 'Позвонить']); items.push(['search', 'search', 'Поиск по чату'], ['info', 'panel', 'Информация']);
  hmenu.innerHTML = items.map(([a, i, t]) => `<button class="ci" data-a="${a}">${ic(i)}<span>${t}</span></button>`).join(''); hmenu.hidden = false;
  const st = $('#stage'), sc = st.getBoundingClientRect().width / st.offsetWidth || 1, r = e.currentTarget.getBoundingClientRect();
  hmenu.style.left = Math.max(8, r.right / sc - hmenu.offsetWidth) + 'px'; hmenu.style.top = (r.bottom + 4) + 'px';
};
hmenu.onclick = e => { const b = e.target.closest('button'); if (!b) return; hmenu.hidden = true; if (b.dataset.a === 'call') $('#ch-call').click(); else if (b.dataset.a === 'search') $('#ch-search').click(); else $('#ch-panel').click(); };
document.addEventListener('click', e => { if (!hmenu.hidden && !e.target.closest('#hmenu')) hmenu.hidden = true; });

/* ================= ГОЛОСОВЫЕ ЗВОНКИ (WebRTC) ================= */
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };
let call = null, callTimer = null, ringCtx = null, ringT = null;
const callAudio = document.createElement('audio'); callAudio.autoplay = true; document.body.appendChild(callAudio);
const callBox = document.createElement('div'); callBox.id = 'call'; callBox.hidden = true; $('#stage').appendChild(callBox);
const fmtDur = sec => Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
function renderCall() {
  if (!call) { callBox.hidden = true; callBox.innerHTML = ''; return; }
  const p = call.peer, st = call.state;
  const status = st === 'ringing' ? 'Входящий звонок…' : st === 'calling' ? 'Вызов…' : st === 'connecting' ? 'Соединение…' : st === 'active' ? fmtDur(call.sec || 0) : (call.endText || 'Звонок завершён');
  const btns = st === 'ringing' ? `<button class="cb ok" id="c-acc" title="Принять">${ic('call')}</button><button class="cb bad" id="c-dec" title="Отклонить">${ic('call')}</button>`
    : st === 'ended' ? '' : `<button class="cb ${call.muted ? 'on' : ''}" id="c-mute" title="Микрофон">${ic(call.muted ? 'micoff' : 'mic')}</button><button class="cb bad" id="c-end" title="Завершить">${ic('call')}</button>`;
  callBox.innerHTML = `<div class="cc"><div class="cav ${st === 'ringing' || st === 'calling' ? 'pulse' : ''}">${uAva(p, 'xl')}</div><h3>${uName(p)}</h3><div class="cst" id="cst">${status}</div><div class="cbtns">${btns}</div></div>`;
  callBox.hidden = false;
  const g = id => callBox.querySelector(id);
  if (g('#c-acc')) g('#c-acc').onclick = acceptCall;
  if (g('#c-dec')) g('#c-dec').onclick = () => { if (call && call.id) socket.emit('call:end', { callId: call.id, reason: 'declined' }); cleanupCall(); };
  if (g('#c-end')) g('#c-end').onclick = () => { if (call && call.id) socket.emit('call:end', { callId: call.id, reason: 'ended' }); cleanupCall(); };
  if (g('#c-mute')) g('#c-mute').onclick = () => { call.muted = !call.muted; (call.stream ? call.stream.getAudioTracks() : []).forEach(t => t.enabled = !call.muted); renderCall(); };
}
function startRing() {
  stopRing();
  try {
    const AC = window.AudioContext || window.webkitAudioContext; ringCtx = new AC();
    const beep = () => { const o = ringCtx.createOscillator(), g = ringCtx.createGain(), t = ringCtx.currentTime; o.frequency.value = 440; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.15, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g); g.connect(ringCtx.destination); o.start(); o.stop(t + 1); };
    beep(); ringT = setInterval(beep, 2000);
  } catch {}
}
function stopRing() { clearInterval(ringT); ringT = null; if (ringCtx) { try { ringCtx.close(); } catch {} ringCtx = null; } }
function freeMedia() { clearInterval(callTimer); callTimer = null; stopRing(); if (call) { try { call.pc && call.pc.close(); } catch {} if (call.stream) call.stream.getTracks().forEach(t => t.stop()); } callAudio.srcObject = null; }
function cleanupCall() { freeMedia(); call = null; renderCall(); }
function endLocal(text) {
  if (!call) return; const c = call; freeMedia(); c.state = 'ended'; c.endText = text; renderCall();
  setTimeout(() => { if (call === c) { call = null; renderCall(); } }, 1400);
}
async function getMic() { try { return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { alert('Нет доступа к микрофону. Разреши его в браузере. На телефоне для звонков нужен защищённый адрес (https).'); return null; } }
function newPc() {
  const pc = new RTCPeerConnection(ICE); call.pc = pc; call.stream.getTracks().forEach(t => pc.addTrack(t, call.stream));
  pc.ontrack = e => { callAudio.srcObject = e.streams[0]; callAudio.play().catch(() => {}); };
  pc.onicecandidate = e => { if (!e.candidate || !call) return; const c = e.candidate.toJSON(); if (call.id) socket.emit('call:ice', { callId: call.id, candidate: c }); else call.outIce.push(c); };
  pc.onconnectionstatechange = () => {
    if (!call || call.pc !== pc) return;
    if (pc.connectionState === 'connected' && call.state !== 'active') { call.state = 'active'; call.sec = 0; stopRing(); renderCall(); callTimer = setInterval(() => { if (!call) return; call.sec++; const el = $('#cst'); if (el) el.textContent = fmtDur(call.sec); }, 1000); }
    else if (pc.connectionState === 'failed') { if (call.id) socket.emit('call:end', { callId: call.id, reason: 'ended' }); endLocal('Не удалось соединиться'); }
  };
  return pc;
}
async function startCall(userId) {
  if (call) return alert('Вы уже в звонке');
  const peer = userById(userId) || (cur && other(cur)); if (!peer) return;
  const stream = await getMic(); if (!stream) return;
  call = { id: null, peer, stream, state: 'calling', out: true, outIce: [], pendingIce: [] }; renderCall();
  const mine = call;
  try {
    const pc = newPc(), offer = await pc.createOffer(); await pc.setLocalDescription(offer);
    const r = await emit('call:invite', { userId, sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    if (call !== mine) { socket.emit('call:end', { callId: r.callId, reason: 'ended' }); return; }
    call.id = r.callId; call.outIce.forEach(c => socket.emit('call:ice', { callId: call.id, candidate: c })); call.outIce = [];
  } catch (e) { if (call === mine) cleanupCall(); alert(e.message); }
}
function onCallIncoming({ callId, from, sdp }) {
  if (call) { socket.emit('call:end', { callId, reason: 'declined' }); return; }
  call = { id: callId, peer: from, state: 'ringing', incoming: true, offer: sdp, pendingIce: [], outIce: [] }; renderCall(); startRing();
  try { if (document.hidden && Notification.permission === 'granted') new Notification(from.name, { body: 'Входящий звонок' }); } catch {}
}
async function acceptCall() {
  const c = call; if (!c || c.state !== 'ringing') return;
  const stream = await getMic(); if (call !== c) { if (stream) stream.getTracks().forEach(t => t.stop()); return; }
  if (!stream) { socket.emit('call:end', { callId: c.id, reason: 'declined' }); return cleanupCall(); }
  c.stream = stream; stopRing(); c.state = 'connecting'; renderCall();
  try {
    const pc = newPc(); await pc.setRemoteDescription(c.offer);
    for (const x of c.pendingIce) await pc.addIceCandidate(x).catch(() => {}); c.pendingIce = [];
    const ans = await pc.createAnswer(); await pc.setLocalDescription(ans);
    await emit('call:accept', { callId: c.id, sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
  } catch (e) { if (call === c) cleanupCall(); alert(e.message); }
}
async function onCallAnswered({ callId, sdp }) {
  if (!call || call.id !== callId || !call.pc) return; call.state = 'connecting'; renderCall();
  try { await call.pc.setRemoteDescription(sdp); for (const x of call.pendingIce) await call.pc.addIceCandidate(x).catch(() => {}); call.pendingIce = []; } catch (e) { endLocal('Ошибка соединения'); }
}
async function onCallIce({ callId, candidate }) {
  if (!call || call.id !== callId) return;
  if (call.pc && call.pc.remoteDescription) await call.pc.addIceCandidate(candidate).catch(() => {}); else call.pendingIce.push(candidate);
}

/* ================= БОНУС ================= */
let bonusInt;
function bonusTimer() {
  const b = $('#bonus-btn'); if (!b) return; clearInterval(bonusInt);
  const tick = () => { const r = 864e5 - (Date.now() - (me.lastBonusClaim || 0)); if (r <= 0) { b.disabled = false; b.textContent = '🎁 Бонус +25 ⭐ +5 💠'; clearInterval(bonusInt); return; } b.disabled = true; b.textContent = `⏳ ${Math.floor(r / 36e5)}ч ${Math.floor(r % 36e5 / 6e4)}м ${Math.floor(r % 6e4 / 1e3)}с`; };
  tick(); bonusInt = setInterval(tick, 1000);
  b.onclick = async () => { try { const r = await emit('bonus:claim'); me = r.me; renderMe(); } catch (e) { alert(e.message); } };
}
function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = size; c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size); resolve(c.toDataURL('image/jpeg', 0.85)); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не удалось прочитать картинку')); }; img.src = url;
  });
}

/* ================= GITPLUS, ТЕГ, РАМКИ ================= */
const FRAME_CATALOG = { avatar: [['frame-av-1', 'Белая'], ['frame-av-2', 'Облако'], ['frame-av-3', 'Небо']], profile: [['frame-prof-1', 'Скелет'], ['frame-prof-2', 'Глаза']] };
const BGS = [['default', 'Стандарт'], ['galaxy', 'Галактика'], ['anime', 'Аниме'], ['samurai', 'Самурай'], ['japan', 'Япония']];
const act = async (fn, tab) => { try { const r = await fn(); if (r && r.me) { me = r.me; renderMe(); } if (tab) openSettings(tab); } catch (e) { alert(e.message); } };
function panePlus(p) {
  const frames = type => `<div class="frames">${[['none', 'Нет'], ...FRAME_CATALOG[type]].map(([id, nm]) => { const owned = id === 'none' || (me.ownedFrames || []).includes(id); const active = ((type === 'avatar' ? me.avatarFrame : me.profileFrame) || 'none') === id;
    return `<div class="fr ${active ? 'active' : ''}" data-t="${type}" data-id="${id}"><div class="frp ${id === 'none' ? '' : (type === 'avatar' ? 'fav-' : 'fprof-') + id.slice(-1)}">${id === 'none' ? '∅' : ''}</div><span>${nm}</span>${id === 'none' ? '' : `<small>${owned ? 'куплена' : '50 ⭐'}</small>`}</div>`; }).join('')}</div>`;
  p.innerHTML = `<div class="wallet big">⭐ ${me.stars} Stars · 💠 ${me.grams} Grams</div>` + (me.plus ? `
    <div class="ok">💎 GitPlus активен</div>
    <div class="field"><label>Второй юзернейм</label><input id="pl-sec" value="${esc(me.secondaryUsername || '')}" placeholder="@name"></div>
    <div class="field"><label>Цена за сообщение вам (⭐)</label><input id="pl-price" type="number" min="0" value="${me.paidPrice || 0}"></div>
    <div class="field"><label>Фон чатов</label><select id="pl-bg" style="width:100%;padding:10px;border-radius:10px;background:var(--panel);color:var(--text);border:0">${BGS.map(([k, t]) => `<option value="${k}" ${k === (me.activeBg || 'default') ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
    <div class="err" id="pl-e"></div><button class="btn" id="pl-save">Сохранить</button>` : `
    <div class="pcard" style="margin:0"><div class="body" style="padding-top:14px"><h3>💎 GitPlus — 100 ⭐</h3><p class="muted small" style="margin-top:6px">Значок 💎, второй юзернейм, платные сообщения (получайте ⭐ за сообщения вам), фоны чатов.</p></div></div>
    <button class="btn" id="pl-buy">Купить GitPlus за 100 ⭐</button>`) + `
    <hr style="border:0;border-top:1px solid var(--line);width:100%">
    <div class="rowx"><span>Тег рядом с именем: <b>${esc(me.tag || 'нет')}</b></span><button class="btn ghost" id="tag-buy">Случайный за 50 ⭐</button></div>
    <div class="field"><label>Рамка аватара</label>${frames('avatar')}</div>
    <div class="field"><label>Рамка профиля</label>${frames('profile')}</div>`;
  if (me.plus) $('#pl-save').onclick = async () => { try { const r = await emit('profile:update', { secondaryUsername: $('#pl-sec').value, paidPrice: $('#pl-price').value, activeBg: $('#pl-bg').value }); me = r.me; renderMe(); $('#pl-e').textContent = ''; $('#pl-e').style.color = '#3fc76b'; $('#pl-e').textContent = 'Сохранено ✓'; } catch (e) { $('#pl-e').style.color = ''; $('#pl-e').textContent = e.message; } };
  else $('#pl-buy').onclick = () => confirm('Купить GitPlus за 100 ⭐?') && act(() => emit('shop:plus'), 'plus');
  $('#tag-buy').onclick = () => confirm('Купить случайный тег за 50 ⭐?') && act(() => emit('shop:tag'), 'plus');
  p.querySelectorAll('.fr').forEach(el => el.onclick = () => { const owned = el.dataset.id === 'none' || (me.ownedFrames || []).includes(el.dataset.id); if (!owned && !confirm('Купить рамку за 50 ⭐?')) return; act(() => emit('shop:frame', { type: el.dataset.t, frameId: el.dataset.id }), 'plus'); });
}

/* ================= ПОДАРКИ / NFT ================= */
const RARITY = [['Обычный', 'Обычные'], ['Редкий', 'Редкие'], ['Эпический', 'Эпические'], ['Мифический', 'Мифические'], ['Легендарный', 'Легендарные']];
const giftCard = (n, extra = '') => `<div class="nftc" data-r="${esc(n.rarity || '')}" style="background:${n.bg}" ${extra}><div class="e">${esc(n.emoji)}</div><div class="n">${esc(n.name)}</div><div class="r">${esc(n.rarity || '')}</div>${n.price ? `<div class="pr">${n.price} ⭐</div>` : ''}</div>`;
const storeHtml = (items, attr) => RARITY.map(([k, t]) => { const g = items.filter(n => n.rarity === k); return g.length ? `<div class="nftsect">${t} · ${g.length}</div>` + g.sort((a, b) => a.price - b.price).map(n => giftCard(n, `${attr}="${n.id}"`)).join('') : ''; }).join('');
/* ===== подарок собеседнику за Stars (кнопка в поле ввода) ===== */
async function openGiftPicker() {
  const o = cur && cur.type === 'private' && other(cur); if (!o) return;
  modal(`<div class="m-head"><span>Подарок для ${esc(o.name)}</span><button class="icon" id="mx" data-ic="x"></button></div><div class="m-pane solo"><div class="wallet big">⭐ ${me.stars} Stars</div><div class="nftgrid" id="gp">Загрузка…</div></div>`);
  $('#mx').onclick = closeModal;
  try { const { items } = await emit('nft:store'); $('#gp').innerHTML = storeHtml(items, 'data-pick'); $('#gp').onclick = e => { const c = e.target.closest('[data-pick]'); if (c) openGiftConfirm(o, items.find(x => x.id === c.dataset.pick)); }; }
  catch (e) { $('#gp').textContent = e.message; }
}
function openGiftConfirm(o, item) {
  const lack = item.price - me.stars;
  modal(`<div class="m-head"><button class="icon" id="gc-back" title="Назад" data-ic="back"></button><span style="margin-left:8px">Подарить подарок</span><button class="icon" id="mx" data-ic="x"></button></div>
  <div class="m-pane solo"><div class="gbig" style="background:${item.bg}">${esc(item.emoji)}</div><div style="text-align:center"><b>${esc(item.name)}</b><div class="muted small">${esc(item.rarity)} · для ${esc(o.name)}</div></div>
  <input id="gc-txt" maxlength="120" placeholder="Подпись (необязательно)" autocomplete="off"><div class="wallet" style="text-align:center">Ваш баланс: ⭐ ${me.stars}</div><div class="err" id="gc-err">${lack > 0 ? `Не хватает ${lack} ⭐` : ''}</div>
  <button class="btn" id="gc-go" ${lack > 0 ? 'disabled' : ''}>Подарить за ${item.price} ⭐</button></div>`, true);
  $('#mx').onclick = closeModal; $('#gc-back').onclick = openGiftPicker;
  $('#gc-go').onclick = async () => { try { const r = await emit('gift:send', { userId: o.id, nftId: item.id, text: $('#gc-txt').value }); me = r.me; renderMe(); closeModal(); } catch (e) { $('#gc-err').textContent = e.message; } };
}
function giftCardHtml(m, fresh) {
  const g = m.gift, out = m.from === me.id, snd = userById(m.from) || (out ? me : null), rec = other(cur), rn = esc(rec ? rec.name : 'Получатель');
  const title = out ? 'Вы отправили подарок' : `Подарок от <span class="gav">${snd ? uAva(snd, 'sm') : ''}</span>${esc(snd ? snd.name : '')}`;
  const line = m.state === 'saved' ? (out ? `${rn} добавил(а) подарок в профиль.` : 'Подарок добавлен в профиль.') : m.state === 'converted' ? (out ? `${rn} обменял(а) подарок на ${g.refund} ⭐.` : `Обменян на ${g.refund} ⭐.`) : (out ? `Ждёт, пока ${rn} добавит его в профиль или обменяет.` : `Добавьте его в свой профиль или обменяйте на ${g.refund} ⭐.`);
  return `<div class="gcard ${fresh ? 'msg-in' : ''}" data-id="${m.id}"><div class="gtile" style="background:${g.bg}">${esc(g.emoji)}</div><div class="gt">${title}</div>${m.text ? `<div class="gcap">«${esc(m.text)}»</div>` : ''}<div class="gx">${line}</div><button class="gbtn" data-gid="${m.id}">Посмотреть</button></div>`;
}
function openGiftDetails(m) {
  const g = m.gift, out = m.from === me.id, canAct = !out && m.state === 'pending';
  const st = m.state === 'saved' ? 'Добавлен в профиль' : m.state === 'converted' ? `Обменян на ${g.refund} ⭐` : 'Ожидает получателя';
  modal(`<div class="m-head"><span>Подарок</span><button class="icon" id="mx" data-ic="x"></button></div><div class="m-pane solo"><div class="gbig" style="background:${g.bg}">${esc(g.emoji)}</div>
  <div style="text-align:center"><b>${esc(g.name)}</b><div class="muted small">${esc(g.rarity)} · ${g.price} ⭐</div>${m.text ? `<div style="margin-top:8px">«${esc(m.text)}»</div>` : ''}</div>
  ${canAct ? `<button class="btn" id="gd-add">Добавить в профиль</button><button class="btn ghost" id="gd-conv">Обменять на ${g.refund} ⭐</button>` : `<div class="muted" style="text-align:center">${st}</div>`}</div>`, true);
  $('#mx').onclick = closeModal;
  const go = (ev, id) => $(id) && ($(id).onclick = async () => { try { const r = await emit(ev, { chatId: cur.id, id: m.id }); me = r.me; renderMe(); closeModal(); } catch (e) { alert(e.message); } });
  go('gift:accept', '#gd-add'); go('gift:convert', '#gd-conv');
}
async function paneGifts(p) {
  p.innerHTML = `<div class="wallet big">⭐ ${me.stars} Stars</div><div class="field"><label>Магазин</label><div class="nftgrid" id="store">Загрузка…</div></div>`;
  try {
    const { items } = await emit('nft:store');
    $('#store').innerHTML = storeHtml(items, 'data-buy');
    $('#store').onclick = e => { const c = e.target.closest('[data-buy]'); if (!c) return; const n = items.find(x => x.id === c.dataset.buy); if (confirm(`Купить ${n.name} за ${n.price} ⭐?`)) act(() => emit('nft:buy', { nftId: n.id }), 'gifts'); };
  } catch (e) { $('#store').textContent = e.message; }
}

/* ================= СТАРТ ================= */
if (token) boot();
