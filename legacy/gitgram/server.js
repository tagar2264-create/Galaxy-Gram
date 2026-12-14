// GitGram server — Node.js 18+ (express + socket.io)
// Читает и новый формат data.json, и старый формат RocketGram (автоматическая миграция).
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';                       // токен Telegram-бота (необязательно)
const VERIFIED_PHONES = (process.env.VERIFIED_PHONES || '+8881488').split(',').map(s => s.trim()); // кому давать галочку
// Белый список: войти и зарегистрироваться можно ТОЛЬКО с этих номеров. Чтобы добавить/убрать номер — правь список и перезапусти сервер.
const ALLOWED_PHONES = new Set([
  '+8881488',
  // украинские
  '+380665912778', '+380687457607', '+380939768557', '+380969598192', '+380998604149', '+380635936471', '+380677591420',
  // американские
  '+12125550160', '+14045550145', '+14155550169', '+13125550170', '+13125550135', '+14155550132', '+12065550136',
  // русские
  '+79523292485', '+79113167586', '+79098557350', '+79161510814', '+79017150915', '+79994607991', '+79263026375'
]);
const allowedUser = u => !!(u && u.phone && ALLOWED_PHONES.has(u.phone));
const DENIED = 'Вход с этим номером запрещён';
const DB_FILE = path.join(__dirname, 'data.json');
const DB_VERSION = 2;

// ---------- каталоги (из RocketGram) ----------
const g = (a, b) => `linear-gradient(135deg, ${a}, ${b})`;
// [id, название, эмодзи, редкость, цена в Stars, цвет 1, цвет 2]
const NFT_STORE = [
  // Обычные
  ['heart', 'Сердечко', '❤️', 'Обычный', 15, '#ff0844', '#ffb199'], ['bear', 'Мишка', '🧸', 'Обычный', 15, '#8e9eab', '#eef2f3'],
  ['gift', 'Подарок', '🎁', 'Обычный', 25, '#f12711', '#f5af19'], ['rocket', 'Ракета', '🚀', 'Обычный', 50, '#00c6ff', '#0072ff'],
  ['balloon', 'Шарик', '🎈', 'Обычный', 15, '#ff5f6d', '#ffc371'], ['candy', 'Конфета', '🍬', 'Обычный', 15, '#ee9ca7', '#ffdde1'],
  ['cookie', 'Печенька', '🍪', 'Обычный', 15, '#b79891', '#94716b'], ['clover', 'Клевер', '🍀', 'Обычный', 20, '#11998e', '#38ef7d'],
  ['coffee', 'Кофе', '☕', 'Обычный', 20, '#614385', '#516395'], ['flower', 'Роза', '🌹', 'Обычный', 20, '#cb2d3e', '#ef473a'],
  ['cake', 'Торт', '🎂', 'Обычный', 20, '#fc5c7d', '#6a82fb'], ['pizza', 'Пицца', '🍕', 'Обычный', 25, '#f09819', '#edde5d'],
  ['snowman', 'Снеговик', '⛄', 'Обычный', 25, '#2193b0', '#6dd5ed'], ['star', 'Звезда', '⭐', 'Обычный', 30, '#f7971e', '#ffd200'],
  ['fire', 'Огонь', '🔥', 'Обычный', 30, '#f83600', '#f9d423'], ['tree', 'Ёлка', '🎄', 'Обычный', 30, '#134e5e', '#71b280'],
  // Редкие
  ['camera', 'Камера', '📸', 'Редкий', 70, '#434343', '#7f7f8c'], ['guitar', 'Гитара', '🎸', 'Редкий', 80, '#f2994a', '#bb6a2c'],
  ['cat', 'Котик', '🐱', 'Редкий', 80, '#ff9966', '#ff5e62'], ['joystick', 'Геймпад', '🎮', 'Редкий', 90, '#4e54c8', '#8f94fb'],
  ['fox', 'Лис', '🦊', 'Редкий', 100, '#f12711', '#f5af19'], ['diamond', 'Бриллиант', '💎', 'Редкий', 100, '#00d2ff', '#928dab'],
  ['trophy', 'Кубок', '🏆', 'Редкий', 120, '#f7b733', '#fc4a1a'], ['unicorn', 'Единорог', '🦄', 'Редкий', 150, '#ff9a9e', '#a18cd1'],
  ['crown', 'Корона', '👑', 'Редкий', 150, '#f6d365', '#fda085'],
  // Эпические
  ['alien', 'Пришелец', '👽', 'Эпический', 250, '#56ab2f', '#a8e063'], ['ghost', 'Привидение', '👻', 'Эпический', 300, '#bdc3c7', '#2c3e50'],
  ['robot', 'Робот', '🤖', 'Эпический', 350, '#2c3e50', '#4ca1af'], ['dragon', 'Дракон', '🐉', 'Эпический', 400, '#cb2d3e', '#1d2b64'],
  ['phoenix', 'Феникс', '🦅', 'Эпический', 450, '#ff416c', '#ff4b2b'], ['crystal', 'Хрустальный шар', '🔮', 'Эпический', 500, '#8e2de2', '#4a00e0'],
  ['ufo', 'НЛО', '🛸', 'Эпический', 550, '#0f2027', '#2c5364'], ['comet', 'Комета', '☄️', 'Эпический', 600, '#1e3c72', '#f5576c'],
  // Мифические
  ['skull', 'Череп', '💀', 'Мифический', 900, '#232526', '#6b6b6b'], ['statue_moyai', 'Moyai Statue', '🗿', 'Мифический', 1000, '#606c88', '#3f4c6b'],
  ['rainbow', 'Радуга', '🌈', 'Мифический', 1100, '#ee0979', '#2575fc'], ['wizard', 'Волшебник', '🧙', 'Мифический', 1200, '#41295a', '#2f0743'],
  ['vampire', 'Вампир', '🧛', 'Мифический', 1300, '#780206', '#061161'], ['trident', 'Трезубец', '🔱', 'Мифический', 1500, '#0575e6', '#021b79'],
  // Легендарные
  ['statue_liberty', 'Liberty Statue', '🗽', 'Легендарный', 2500, '#2b5876', '#4e4376'], ['castle', 'Замок', '🏰', 'Легендарный', 3000, '#8360c3', '#2ebf91'],
  ['galaxy', 'Галактика', '🌌', 'Легендарный', 4000, '#0f0c29', '#7b4397'], ['sun', 'Солнце', '☀️', 'Легендарный', 5000, '#f12711', '#ffd200'],
  ['money', 'Мешок денег', '💰', 'Легендарный', 6000, '#134e5e', '#f7b733'], ['globe', 'Планета', '🌍', 'Легендарный', 8000, '#1d976c', '#2193b0'],
  ['infinity', 'Бесконечность', '♾️', 'Легендарный', 10000, '#000000', '#e100ff']
].map(([id, name, emoji, rarity, price, c1, c2]) => ({ id, name, emoji, rarity, bg: g(c1, c2), price }));
const FRAMES = { avatar: ['frame-av-1', 'frame-av-2', 'frame-av-3'], profile: ['frame-prof-1', 'frame-prof-2'] };
const FRAME_PRICE = 50, PLUS_PRICE = 100, TAG_PRICE = 50;
const BACKGROUNDS = ['default', 'galaxy', 'anime', 'samurai', 'japan'];
const TAGS = ['GOD', 'ALPHA', 'PRO', 'NINJA', 'BOSS', 'KING'];
const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '🎉', '👎'];
const STICKER_RE = /^\/stickers\/[1-9]\d{0,2}\.png$/;
const AVATAR_RE = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const COLORS = ['#e17076', '#faa774', '#a695e7', '#7bc862', '#6ec9cb', '#65aadd', '#ee7aae'];
const rnd = a => a[Math.floor(Math.random() * a.length)];
const uid = () => crypto.randomBytes(8).toString('hex');
const colorFor = id => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return COLORS[h % COLORS.length]; };
const normPhone = p => '+' + String(p).replace(/\D/g, '');

// ---------- пароли (формат scrypt$salt$hash — совместим с RocketGram) ----------
function hashPw(pw) { const salt = crypto.randomBytes(16).toString('hex'); return 'scrypt$' + salt + '$' + crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function checkPw(pw, stored) {
  if (!stored) return true;
  if (!stored.startsWith('scrypt$')) { const x = Buffer.from(String(pw)), y = Buffer.from(stored); return x.length === y.length && crypto.timingSafeEqual(x, y); }
  const [, salt, hash] = stored.split('$'); const a = Buffer.from(hash, 'hex'), b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- база + миграция из RocketGram ----------
function newUserObj(p) {
  const id = uid();
  return { id, phone: p.phone || null, username: p.username, name: p.name, bio: '', color: colorFor(id), banner: '#2b5278', avatar: null, pw: null,
    tgChatId: null, linkCode: null, stars: 1000, grams: 500, lastBonusClaim: 0, plus: false, paidPrice: 0, activeBg: 'default', tag: null,
    verified: p.phone ? VERIFIED_PHONES.includes(p.phone) : false, nfts: [], activeNft: null, avatarFrame: 'none', profileFrame: 'none', ownedFrames: [], secondaryUsername: null, birthday: null, devices: {}, createdAt: Date.now() };
}
function migrateRocketGram(old) {
  const out = { version: DB_VERSION, users: {}, chats: {}, sessions: {} };
  const idMap = {};
  for (const [key, u] of Object.entries(old.users || {})) {
    const id = u.id || uid(); idMap[id] = id;
    let un = String(u.username || '').replace(/^@/, '').toLowerCase(); if (!/^[a-z0-9_]{3,32}$/.test(un)) un = 'user_' + id.slice(0, 6);
    const sec = u.secondaryUsername ? String(u.secondaryUsername).replace(/^@/, '').toLowerCase() : null;
    out.users[id] = Object.assign(newUserObj({ phone: normPhone(u.phone || key), username: un, name: u.name || un }), {
      id, color: colorFor(id), bio: u.bio === 'RocketGram User' ? '' : String(u.bio || ''), avatar: AVATAR_RE.test(String(u.avatar || '')) ? u.avatar : null,
      pw: u.cloudPassword || null, stars: +u.stars || 0, grams: +u.grams || 0, lastBonusClaim: u.lastBonusClaim || 0, plus: !!u.rocketPlus, paidPrice: +u.paidMessagesPrice || 0,
      activeBg: u.activeBg || 'default', tag: u.tag || null, verified: u.isVerified === true || VERIFIED_PHONES.includes(normPhone(u.phone || key)),
      nfts: Array.isArray(u.nfts) ? u.nfts : [], activeNft: u.activeNft || null, avatarFrame: u.avatarFrame || 'none', profileFrame: u.profileFrame || 'none',
      ownedFrames: Array.isArray(u.ownedFrames) ? u.ownedFrames : [], secondaryUsername: sec
    });
  }
  const allIds = Object.keys(out.users);
  for (const c of (old.chats || [])) {
    if (c.type === 'private' && Array.isArray(c.members)) {
      const members = c.members.filter(m => out.users[m]); if (members.length < 2) continue;
      const id = 'p_' + [...members].sort().join('_');
      out.chats[id] = { id, type: 'private', title: '', color: '', owner: null, public: false, username: null, members, messages: [] };
    } else {
      out.chats[c.id] = { id: c.id, type: c.type === 'channel' ? 'channel' : 'group', title: c.name || 'Чат', color: colorFor(c.id), owner: out.users[c.creatorId] ? c.creatorId : null,
        admins: (c.admins || []).filter(a => out.users[a]), public: true, username: c.username ? String(c.username).replace(/^@/, '').toLowerCase() : null,
        members: c.id === 'general' ? [...allIds] : (out.users[c.creatorId] ? [c.creatorId] : []), messages: [] };
    }
  }
  for (const m of (old.messages || [])) {
    let chatId = m.chatId; const oc = (old.chats || []).find(c => c.id === chatId);
    if (oc && oc.type === 'private') chatId = 'p_' + [...oc.members].sort().join('_');
    const c = out.chats[chatId]; if (!c) continue;
    const from = m.user && m.user.id; if (!out.users[from]) continue;
    if (!c.members.includes(from)) c.members.push(from);
    c.messages.push({ id: m.id || uid(), from, type: m.isSticker ? 'sticker' : 'text', text: String(m.text || ''), replyTo: m.replyTo && m.replyTo.id || null,
      time: m.ts || Date.now(), edited: false, reactions: m.reactions || {}, readBy: [] });
  }
  for (const c of Object.values(out.chats)) { c.messages.forEach(m => m.readBy = [...c.members]); c.messages.sort((a, b) => a.time - b.time); if (c.messages.length > 20000) c.messages = c.messages.slice(-20000); }
  return out;
}
let db;
function loadDb() {
  if (!fs.existsSync(DB_FILE)) return { version: DB_VERSION, users: {}, chats: {}, sessions: {} };
  let raw;
  try { raw = JSON.parse(fs.readFileSync(DB_FILE, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { const b = DB_FILE + '.corrupt-' + Date.now(); try { fs.copyFileSync(DB_FILE, b); } catch {} console.error('data.json повреждён! Копия: ' + b + '. Сервер остановлен, чтобы не потерять данные.'); process.exit(1); }
  if (raw.version === DB_VERSION) return raw;
  const bak = path.join(__dirname, 'data.rocketgram-backup.json'); try { fs.copyFileSync(DB_FILE, bak); } catch {}
  const out = migrateRocketGram(raw);
  console.log(`[GitGram] data.json из RocketGram перенесён: пользователей ${Object.keys(out.users).length}, чатов ${Object.keys(out.chats).length}, сообщений ${Object.values(out.chats).reduce((n, c) => n + c.messages.length, 0)}. Копия оригинала: ${bak}`);
  return out;
}
db = loadDb();
db.stories = db.stories || []; // истории живут 24 часа
db.sessionDev = db.sessionDev || {}; // токен сессии -> устройство
db.tgContacts = db.tgContacts || {}; // телефон -> chat_id бота (номер, которым поделились в боте)
if (!db.chats.general) db.chats.general = { id: 'general', type: 'group', title: 'Общий чат', color: '#5c75d6', owner: null, admins: [], public: true, username: 'general', members: Object.keys(db.users), messages: [] };
let saveTimer = null;
function flush() { if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; } const tmp = DB_FILE + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(db, null, 2)); fs.renameSync(tmp, DB_FILE); }
const save = () => { if (saveTimer) return; saveTimer = setTimeout(() => { saveTimer = null; try { flush(); } catch (e) { console.error('Ошибка сохранения:', e); } }, 300); };
flush();
['SIGINT', 'SIGTERM'].forEach(s => process.on(s, () => { try { flush(); } catch {} process.exit(0); }));

// ---------- логин: телефон или юзернейм ----------
function parseLogin(s) {
  s = String(s || '').trim();
  if (/^\+?[\d\s()-]{7,}$/.test(s)) return { key: 'p:' + s.replace(/\D/g, ''), phone: normPhone(s) };
  const u = s.replace(/^@/, '').toLowerCase();
  if (/^[a-z0-9_]{3,32}$/.test(u)) return { key: 'u:' + u, username: u };
  return null;
}
const findUser = p => Object.values(db.users).find(u => (p.phone && u.phone === p.phone) || (p.username && (u.username === p.username || u.secondaryUsername === p.username)));
const usernameTaken = (n, except) => Object.values(db.users).some(u => u.id !== except && (u.username === n || u.secondaryUsername === n)) || Object.values(db.chats).some(c => c.username === n);
function createUser(p, name) {
  let username = p.username;
  if (!username) { do { username = 'user_' + crypto.randomBytes(3).toString('hex'); } while (usernameTaken(username)); }
  const u = newUserObj({ phone: p.phone, username, name: (name || '').trim().slice(0, 32) || username });
  if (u.phone && db.tgContacts[u.phone]) u.tgChatId = db.tgContacts[u.phone];
  db.users[u.id] = u;
  if (db.chats.general && !db.chats.general.members.includes(u.id)) db.chats.general.members.push(u.id);
  save(); return u;
}

// ---------- Telegram-бот (для кодов) ----------
let botName = '';
async function tg(method, body) { const r = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); return r.json(); }
async function botLoop() {
  try { const me = await tg('getMe', {}); botName = me.result && me.result.username; console.log('[GitGram] Telegram-бот подключён: @' + botName); } catch (e) { console.log('[GitGram] бот не запустился:', e.message); return; }
  let off = 0;
  for (;;) {
    try {
      const r = await tg('getUpdates', { offset: off, timeout: 25 });
      for (const u of r.result || []) {
        off = u.update_id + 1; const m = u.message; if (!m) continue;
        const kb = { keyboard: [[{ text: '📱 Поделиться номером', request_contact: true }]], resize_keyboard: true, one_time_keyboard: true };
        if (m.contact) { // пользователь нажал кнопку «Поделиться номером»
          if (m.contact.user_id !== (m.from && m.from.id)) { tg('sendMessage', { chat_id: m.chat.id, text: '❌ Нужно отправить свой собственный номер кнопкой ниже.', reply_markup: kb }); continue; }
          const phone = normPhone(m.contact.phone_number); db.tgContacts[phone] = m.chat.id;
          const usr = Object.values(db.users).find(x => x.phone === phone); if (usr) usr.tgChatId = m.chat.id;
          save();
          tg('sendMessage', { chat_id: m.chat.id, text: usr ? `✅ Номер ${phone} привязан к вашему аккаунту GitGram. Коды входа будут приходить сюда.` : `✅ Номер ${phone} сохранён. Теперь войдите в GitGram с этим номером — код придёт сюда.`, reply_markup: { remove_keyboard: true } });
          continue;
        }
        if (!m.text) continue; const t = m.text.trim();
        if (t.startsWith('/link')) {
          const code = t.split(/\s+/)[1]; const usr = Object.values(db.users).find(x => x.linkCode && x.linkCode === code);
          if (usr) { usr.tgChatId = m.chat.id; usr.linkCode = null; save(); tg('sendMessage', { chat_id: m.chat.id, text: '✅ Бот привязан к аккаунту GitGram. Коды входа будут приходить сюда.' }); }
          else tg('sendMessage', { chat_id: m.chat.id, text: '❌ Неверный код привязки.' });
        } else tg('sendMessage', { chat_id: m.chat.id, text: 'Это бот кодов входа GitGram.\nНажмите кнопку ниже и поделитесь номером телефона — коды входа для этого номера будут приходить сюда.\n(Если вы входите по юзернейму: GitGram → Настройки → Безопасность → код привязки, затем /link КОД.)', reply_markup: kb });
      }
    } catch (e) { await new Promise(r => setTimeout(r, 5000)); }
  }
}
if (BOT_TOKEN) botLoop(); else console.log('[GitGram] BOT_TOKEN не задан — коды входа только в консоль.');

// ---------- коды входа ----------
const pending = new Map(), temps = new Map();
async function sendCode(key, user, label, phone) {
  const code = String(crypto.randomInt(10000, 100000));
  pending.set(key, { code, exp: Date.now() + 5 * 60e3, tries: 0 });
  let channel = 'console';
  const chatTo = (user && user.tgChatId) || (phone && db.tgContacts[phone]);
  if (chatTo && BOT_TOKEN) { try { const r = await tg('sendMessage', { chat_id: chatTo, text: `🔐 Код входа GitGram: ${code}\nНикому его не сообщайте.` }); if (r.ok) channel = 'telegram'; } catch {} }
  console.log(`[GitGram] Код для ${label}: ${code}  (канал: ${channel})`);
  return channel;
}
// ---------- доверенные устройства: код и номер нужны один раз на новое устройство ----------
const DEV_RE = /^[a-f0-9]{32,64}$/;
const devHash = d => crypto.createHash('sha256').update(String(d)).digest('hex');
const isTrusted = (u, d) => !!(u && DEV_RE.test(String(d || '')) && u.devices && u.devices[devHash(d)]);
function parseUA(ua) {
  ua = String(ua || '');
  const type = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'tablet' : /iPhone|iPod|Android.*Mobile|Mobile/i.test(ua) ? 'phone' : 'computer';
  const os = /Windows/i.test(ua) ? 'Windows' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' : /Linux/i.test(ua) ? 'Linux' : '';
  const browser = /Electron/i.test(ua) ? 'GitGram Desktop' : /Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /YaBrowser/i.test(ua) ? 'Яндекс Браузер' : /Firefox|FxiOS/i.test(ua) ? 'Firefox' : /Chrome|CriOS/i.test(ua) ? 'Chrome' : /Safari/i.test(ua) ? 'Safari' : '';
  return { type, os, browser };
}
const cleanIp = ip => String(ip || '').replace(/^::ffff:/, '');
const reqIp = req => cleanIp(String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || req.ip || (req.socket && req.socket.remoteAddress));
const geoCache = new Map();
async function geo(ip) { // примерное место по IP (сервис ip-api.com). Отключить: GEO=off
  if (!ip || process.env.GEO === 'off') return 'Неизвестно';
  if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|fe80|fc|fd)/i.test(ip)) return 'Локальная сеть';
  if (geoCache.has(ip)) return geoCache.get(ip);
  try {
    const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 3000);
    const r = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?lang=ru&fields=status,country,city`, { signal: ctl.signal }); clearTimeout(tm);
    const j = await r.json(); const v = j.status === 'success' ? [j.city, j.country].filter(Boolean).join(', ') || 'Неизвестно' : 'Неизвестно';
    geoCache.set(ip, v); return v;
  } catch { return 'Неизвестно'; }
}
function touchRec(rec, meta) {
  const info = parseUA(meta && meta.ua); Object.assign(rec, info, { last: Date.now(), ip: (meta && meta.ip) || rec.ip || '' });
  if (rec.loc === undefined || rec.locIp !== rec.ip) geo(rec.ip).then(v => { rec.loc = v; rec.locIp = rec.ip; save(); });
}
const DEV_T = { computer: 'Компьютер', phone: 'Телефон', tablet: 'Планшет' };
const devLabel = r => [DEV_T[r.type] || 'Устройство', r.os, r.browser].filter(Boolean).join(' · ');
// вход с НОВОГО устройства: остальные устройства получают предупреждение «Это были Вы?»
function registerLogin(user, d, meta) {
  const h0 = DEV_RE.test(String(d || '')) ? devHash(d) : null;
  const existed = !!(h0 && user.devices && user.devices[h0]), hadOthers = Object.keys(user.devices || {}).length > 0;
  const h = trustDevice(user, d, meta);
  if (h && !existed && hadOthers) announceLogin(user, h).catch(() => {});
  return h;
}
async function announceLogin(user, h) {
  const rec = user.devices[h]; if (!rec) return;
  if (!rec.loc || rec.loc === 'Неизвестно') rec.loc = await geo(rec.ip);
  const now = Date.now(), a = { id: uid(), h, name: devLabel(rec), loc: rec.loc && rec.loc !== 'Неизвестно' ? rec.loc : '', ip: rec.ip || '', time: now };
  user.alerts = (user.alerts || []).filter(x => now - x.time < 7 * 864e5 && x.h !== h).slice(-4).concat(a); save();
  try { for (const sk of io.sockets.sockets.values()) if (sk.uid === user.id && sk.devHash !== h) sk.emit('login:alert', a); } catch {}
}
const pendingAlerts = (u, devHash) => (u.alerts || []).filter(a => Date.now() - a.time < 7 * 864e5 && a.h !== devHash);
function trustDevice(u, d, meta) {
  if (!DEV_RE.test(String(d || ''))) return null;
  const h = devHash(d); u.devices = u.devices || {};
  const rec = u.devices[h] || (u.devices[h] = { t: Date.now() }); touchRec(rec, meta);
  const keys = Object.keys(u.devices); if (keys.length > 15) delete u.devices[keys.sort((a, b) => u.devices[a].t - u.devices[b].t)[0]];
  save(); return h;
}
const limits = new Map();
function limited(ip) { const now = Date.now(); const l = (limits.get(ip) || []).filter(t => now - t < 60000); if (l.length >= 12) { limits.set(ip, l); return true; } l.push(now); limits.set(ip, l); return false; }
setInterval(() => limits.clear(), 600000).unref();

// ---------- представления пользователей ----------
const STORY_TTL = 864e5, STORY_BGS = 8;
const liveStories = () => { const now = Date.now(); if (db.stories.some(x => now - x.time >= STORY_TTL)) db.stories = db.stories.filter(x => now - x.time < STORY_TTL); return db.stories; };
const hasStory = id => liveStories().some(x => x.user === id);
const online = new Map();
const pubNfts = u => (u.nfts || []).map(({ id, name, emoji, rarity, bg, uniqueId }) => ({ id, name, emoji, rarity, bg, uniqueId }));
function pub(u) {
  if (!u) return null;
  return { id: u.id, name: u.name, username: u.username, secondaryUsername: u.secondaryUsername, bio: u.bio, color: u.color, banner: u.banner, avatar: u.avatar, tag: u.tag, plus: !!u.plus, verified: !!u.verified,
    birthday: u.birthday || null, story: hasStory(u.id), avatarFrame: u.avatarFrame, profileFrame: u.profileFrame, activeNft: u.activeNft || null, nfts: pubNfts(u), paidPrice: u.plus ? u.paidPrice : 0, online: (online.get(u.id) || 0) > 0 };
}
const mePub = u => Object.assign(pub(u), { phone: u.phone, hasPassword: !!u.pw, tgLinked: !!u.tgChatId, stars: u.stars, grams: u.grams, lastBonusClaim: u.lastBonusClaim, activeBg: u.activeBg, ownedFrames: u.ownedFrames, nfts: u.nfts });
const newSession = (id, dev) => { const t = uid() + uid(); db.sessions[t] = id; if (dev) db.sessionDev[t] = dev; save(); return t; };

const app = express();
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));
const wrap = fn => async (req, res) => { try { await fn(req, res); } catch (e) { res.status(400).json({ error: e.message }); } };
const authed = fn => wrap((req, res) => { const id = db.sessions[req.headers.authorization]; if (!id || !allowedUser(db.users[id])) throw new Error('Не авторизован'); return fn(req, res, db.users[id]); });

app.post('/api/auth/start', wrap(async (req, res) => {
  if (limited(req.ip)) throw new Error('Слишком много попыток, подожди минуту');
  const p = parseLogin(req.body.login);
  if (!p) throw new Error('Введите номер телефона (+7...) или юзернейм (a-z, 0-9, _; от 3 символов)');
  const user = findUser(p);
  if (p.phone ? !ALLOWED_PHONES.has(p.phone) : !allowedUser(user)) throw new Error(DENIED);
  if (isTrusted(user, req.body.deviceId)) return res.json({ trusted: true }); // это устройство уже подтверждено — код не нужен
  const channel = await sendCode(p.key, user, p.phone || '@' + p.username, p.phone);
  res.json({ isNew: !user, channel, bot: botName || null });
}));
app.post('/api/auth/verify', wrap(async (req, res) => {
  if (limited(req.ip)) throw new Error('Слишком много попыток, подожди минуту');
  const p = parseLogin(req.body.login); if (!p) throw new Error('Неверный логин');
  const rec = pending.get(p.key);
  if (!rec || rec.exp < Date.now()) throw new Error('Код истёк, запросите новый');
  if (++rec.tries > 5) { pending.delete(p.key); throw new Error('Слишком много попыток'); }
  if (String(req.body.code).trim() !== rec.code) throw new Error('Неверный код');
  pending.delete(p.key);
  if (p.phone ? !ALLOWED_PHONES.has(p.phone) : !allowedUser(findUser(p))) throw new Error(DENIED);
  let user = findUser(p); if (!user) user = createUser(p, req.body.name);
  if (user.pw) { const temp = uid() + uid(); temps.set(temp, { userId: user.id, deviceId: req.body.deviceId, meta: { ua: req.headers['user-agent'], ip: reqIp(req) }, exp: Date.now() + 5 * 60e3, tries: 0 }); return res.json({ needPassword: true, temp }); }
  const dh = registerLogin(user, req.body.deviceId, { ua: req.headers['user-agent'], ip: reqIp(req) });
  res.json({ token: newSession(user.id, dh) });
}));
app.post('/api/auth/device', wrap(async (req, res) => { // вход без кода с доверенного устройства
  if (limited(req.ip)) throw new Error('Слишком много попыток, подожди минуту');
  const p = parseLogin(req.body.login); const user = p && findUser(p);
  if (!allowedUser(user)) throw new Error(DENIED);
  if (!isTrusted(user, req.body.deviceId)) throw new Error('Устройство не подтверждено');
  const dh = trustDevice(user, req.body.deviceId, { ua: req.headers['user-agent'], ip: reqIp(req) });
  res.json({ token: newSession(user.id, dh) });
}));
app.post('/api/auth/password', wrap(async (req, res) => {
  const t = temps.get(req.body.temp);
  if (!t || t.exp < Date.now()) throw new Error('Время вышло, войдите заново');
  if (++t.tries > 5) { temps.delete(req.body.temp); throw new Error('Слишком много попыток'); }
  const user = db.users[t.userId];
  if (!allowedUser(user)) throw new Error(DENIED);
  if (!checkPw(String(req.body.password || ''), user.pw)) throw new Error('Неверный облачный пароль');
  temps.delete(req.body.temp); const dh = registerLogin(user, t.deviceId, t.meta);
  if (!user.pw.startsWith('scrypt$')) { user.pw = hashPw(String(req.body.password).slice(0, 128)); save(); } // апгрейд старого пароля из RocketGram
  res.json({ token: newSession(user.id, dh) });
}));
app.post('/api/me/password', authed((req, res, user) => {
  const { current, next } = req.body;
  if (user.pw && !checkPw(String(current || ''), user.pw)) throw new Error('Текущий пароль неверный');
  if (!next) user.pw = null; else { if (String(next).length < 4) throw new Error('Минимум 4 символа'); user.pw = hashPw(String(next).slice(0, 128)); }
  save(); res.json({ hasPassword: !!user.pw });
}));
app.post('/api/me/linkcode', authed((req, res, user) => { if (!BOT_TOKEN) throw new Error('На сервере не задан BOT_TOKEN'); user.linkCode = crypto.randomBytes(4).toString('hex'); save(); res.json({ code: user.linkCode, bot: botName }); }));
app.post('/api/me/unlink', authed((req, res, user) => { user.tgChatId = null; if (user.phone) delete db.tgContacts[user.phone]; save(); res.json({ ok: true }); }));
app.post('/api/logout', authed((req, res) => { delete db.sessions[req.headers.authorization]; save(); res.json({ ok: true }); }));

// ---------- чаты ----------
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 8e6 });
const prev = m => ({ text: m.type === 'text' ? m.text : ({ image: '📷 Фото', voice: '🎤 Голосовое', file: '📎 Файл', sticker: '🖼 Стикер', call: '📞 Звонок', gift: '🎁 Подарок' }[m.type] || ''), time: m.time, from: m.from });
function view(c, me) {
  const last = c.messages[c.messages.length - 1];
  return { id: c.id, type: c.type, title: c.title, color: c.color, owner: c.owner, admins: c.admins || [], public: !!c.public, username: c.username || null, members: c.members.map(m => pub(db.users[m])).filter(Boolean), last: last ? prev(last) : null, unread: c.messages.filter(m => m.from !== me && !(m.readBy || []).includes(me)).length };
}
const emitChat = c => c.members.forEach(m => io.to('u:' + m).emit('chat:update', view(c, m)));
const toMembers = (c, ev, data) => c.members.forEach(m => io.to('u:' + m).emit(ev, data));
const isAdmin = (c, id) => c.owner === id || (c.admins || []).includes(id);
function getPrivate(a, b) {
  const id = a === b ? 's_' + a : 'p_' + [a, b].sort().join('_');
  if (!db.chats[id]) { db.chats[id] = { id, type: a === b ? 'saved' : 'private', title: '', color: '', owner: null, public: false, members: a === b ? [a] : [a, b], messages: [] }; save(); }
  return db.chats[id];
}
const pushMe = u => io.to('u:' + u.id).emit('update:me', mePub(u));
const pushPub = u => Object.values(db.chats).filter(c => c.members.includes(u.id)).forEach(emitChat);

io.use((s, next) => { const id = db.sessions[s.handshake.auth && s.handshake.auth.token]; if (!id || !allowedUser(db.users[id])) return next(new Error('auth')); s.uid = id; next(); });
function pushMsg(c, m) { c.messages.push(m); if (c.messages.length > 20000) c.messages.shift(); save(); toMembers(c, 'msg:new', { chatId: c.id, msg: m }); emitChat(c); }
// ---------- голосовые звонки (WebRTC; сервер только передаёт сигналы) ----------
const calls = new Map(); // callId -> { a: звонящий, b: вызываемый, state: 'ringing'|'active', t, since }
function endCall(callId, reason, by) {
  const c = calls.get(callId); if (!c) return; calls.delete(callId);
  [c.a, c.b].forEach(id => io.to('u:' + id).emit('call:ended', { callId, reason, by }));
  const dur = c.state === 'active' ? Math.max(0, Math.round((Date.now() - c.since) / 1000)) : 0;
  const text = c.state === 'active' ? 'ended' : (by === c.b && reason === 'declined' ? 'declined' : 'missed');
  const chat = getPrivate(c.a, c.b);
  const m = { id: uid(), from: c.a, type: 'call', text, dur, time: Date.now(), edited: false, reactions: {}, readBy: [c.a] };
  chat.messages.push(m); save(); toMembers(chat, 'msg:new', { chatId: chat.id, msg: m }); emitChat(chat);
}
const inCall = id => [...calls.values()].some(c => c.a === id || c.b === id);
function revokeDevice(userId, h) { // завершить сеансы устройства и убрать его из доверенных
  const u = db.users[userId]; if (u && u.devices) delete u.devices[h];
  for (const [t, d] of Object.entries(db.sessionDev)) if (d === h && db.sessions[t] === userId) { delete db.sessions[t]; delete db.sessionDev[t]; }
  try { for (const sk of io.sockets.sockets.values()) if (sk.uid === userId && sk.devHash === h) { sk.emit('auth:revoked'); sk.disconnect(true); } } catch {}
  save();
}
io.on('connection', socket => {
  const me = socket.uid; const user = () => db.users[me];
  socket.join('u:' + me);
  { const a = socket.handshake.auth || {}; socket.devHash = db.sessionDev[a.token] || (DEV_RE.test(String(a.deviceId || '')) ? devHash(a.deviceId) : null);
    const rec = socket.devHash && user().devices && user().devices[socket.devHash];
    if (rec) { touchRec(rec, { ua: socket.handshake.headers['user-agent'], ip: cleanIp(String(socket.handshake.headers['x-forwarded-for'] || '').split(',')[0].trim() || socket.handshake.address) }); save(); } }
  online.set(me, (online.get(me) || 0) + 1);
  if (online.get(me) === 1) io.emit('presence', { userId: me, online: true });
  getPrivate(me, me);
  const on = (ev, fn) => socket.on(ev, async (data, ack) => { try { const r = await fn(data || {}); ack && ack({ ok: true, ...r }); } catch (e) { ack && ack({ ok: false, error: e.message }); } });
  const member = id => { const c = db.chats[id]; if (!c || !c.members.includes(me)) throw new Error('Нет доступа'); return c; };
  const done = u => { save(); pushMe(u); pushPub(u); return { me: mePub(u) }; };

  on('init', () => ({ me: mePub(user()), chats: Object.values(db.chats).filter(c => c.members.includes(me)).map(c => view(c, me)), stickers: [1, 2, 3, 4, 5], alerts: pendingAlerts(user(), socket.devHash) }));
  on('chat:open', ({ chatId }) => {
    const c = member(chatId); let changed = false;
    c.messages.forEach(m => { if (!(m.readBy || (m.readBy = [])).includes(me)) { m.readBy.push(me); changed = true; } });
    if (changed) { save(); emitChat(c); }
    return { messages: c.messages.slice(-200) };
  });
  on('msg:send', ({ chatId, text, type = 'text', data, name, replyTo }) => {
    const c = member(chatId);
    if (c.type === 'channel' && !isAdmin(c, me)) throw new Error('В канале пишут только админы');
    if (!['text', 'image', 'voice', 'file', 'sticker'].includes(type)) throw new Error('Тип?');
    if (type === 'text' && !String(text || '').trim()) throw new Error('Пусто');
    if (type === 'sticker' && !STICKER_RE.test(String(text))) throw new Error('Стикер?');
    if (c.type === 'private') { // платные сообщения (GitPlus)
      const rec = db.users[c.members.find(x => x !== me)];
      const price = rec && rec.plus ? rec.paidPrice : 0;
      if (price > 0) { if (user().stars < price) throw new Error(`Нужно ${price} ⭐ чтобы написать этому пользователю`); user().stars -= price; rec.stars += price; pushMe(user()); pushMe(rec); }
    }
    const m = { id: uid(), from: me, type, text: String(text || '').slice(0, 4000), data: ['text', 'sticker'].includes(type) ? undefined : String(data || '').slice(0, 6e6), name: name ? String(name).slice(0, 100) : undefined, replyTo: replyTo || null, time: Date.now(), edited: false, reactions: {}, readBy: [me] };
    c.messages.push(m); if (c.messages.length > 20000) c.messages.shift();
    save(); toMembers(c, 'msg:new', { chatId, msg: m }); emitChat(c);
    return { id: m.id };
  });
  on('msg:edit', ({ chatId, id, text }) => {
    const c = member(chatId); const m = c.messages.find(x => x.id === id);
    if (!m || m.from !== me || m.type !== 'text') throw new Error('Нельзя');
    m.text = String(text).slice(0, 4000); m.edited = true; save(); toMembers(c, 'msg:update', { chatId, msg: m }); emitChat(c);
  });
  on('msg:delete', ({ chatId, id }) => {
    const c = member(chatId); const i = c.messages.findIndex(x => x.id === id);
    if (i < 0 || c.messages[i].type === 'gift' || (c.messages[i].from !== me && !(c.type !== 'private' && isAdmin(c, me)))) throw new Error('Нельзя');
    c.messages.splice(i, 1); save(); toMembers(c, 'msg:del', { chatId, id }); emitChat(c);
  });
  on('msg:react', ({ chatId, id, emoji }) => {
    if (!REACTIONS.includes(emoji)) throw new Error('Реакция?');
    const c = member(chatId); const m = c.messages.find(x => x.id === id); if (!m) throw new Error('?');
    const a = m.reactions[emoji] = m.reactions[emoji] || []; const i = a.indexOf(me); if (i >= 0) a.splice(i, 1); else a.push(me);
    if (!a.length) delete m.reactions[emoji];
    save(); toMembers(c, 'msg:update', { chatId, msg: m });
  });
  on('typing', ({ chatId }) => { const c = member(chatId); c.members.filter(x => x !== me).forEach(x => io.to('u:' + x).emit('typing', { chatId, userId: me })); });

  on('user:search', ({ q }) => {
    q = String(q || '').trim().replace(/^@/, '').toLowerCase(); if (!q) return { users: [], chats: [] };
    const users = Object.values(db.users).filter(u => u.id !== me && (u.username.includes(q) || (u.secondaryUsername || '').includes(q) || u.name.toLowerCase().includes(q))).slice(0, 20).map(pub);
    const chats = Object.values(db.chats).filter(c => c.public && !c.members.includes(me) && (c.title.toLowerCase().includes(q) || (c.username || '').includes(q))).slice(0, 10).map(c => view(c, me));
    return { users, chats };
  });
  on('user:get', ({ userId }) => { const u = db.users[userId]; if (!u) throw new Error('Не найден'); return { user: pub(u) }; });
  on('chat:private', ({ userId }) => { if (!db.users[userId]) throw new Error('Нет такого'); const c = getPrivate(me, userId); emitChat(c); return { chat: view(c, me) }; });
  on('chat:create', ({ type, title, username, members = [], public: isPublic = true }) => {
    if (!['group', 'channel'].includes(type)) throw new Error('Тип?');
    title = String(title || '').trim().slice(0, 64); if (!title) throw new Error('Название?');
    let un = null; if (username && String(username).trim()) { un = String(username).replace(/^@/, '').toLowerCase(); if (!/^[a-z0-9_]{3,32}$/.test(un)) throw new Error('Юзернейм: 3–32 символа (латиница, цифры, _)'); if (usernameTaken(un)) throw new Error('Юзернейм занят'); }
    const ids = new Set([me]);
    members.forEach(n => { const u = Object.values(db.users).find(x => x.username === String(n).replace(/^@/, '').toLowerCase()); if (u) ids.add(u.id); });
    const c = { id: uid(), type, title, color: rnd(COLORS), owner: me, admins: [], public: !!isPublic, username: un, members: [...ids], messages: [] };
    db.chats[c.id] = c; save(); emitChat(c); return { chat: view(c, me) };
  });
  on('chat:join', ({ chatId }) => { const c = db.chats[chatId]; if (!c || !c.public) throw new Error('Нельзя'); if (!c.members.includes(me)) c.members.push(me); save(); emitChat(c); return { chat: view(c, me) }; });
  on('chat:leave', ({ chatId }) => { const c = member(chatId); if (c.type === 'private' || c.type === 'saved') throw new Error('Нельзя'); c.members = c.members.filter(x => x !== me); save(); socket.emit('chat:gone', { chatId }); emitChat(c); });

  on('profile:update', ({ name, username, bio, color, banner, avatar, removeAvatar, paidPrice, activeBg, secondaryUsername, birthday }) => {
    const u = user();
    if (birthday !== undefined) {
      if (!birthday) u.birthday = null;
      else { const d = new Date(birthday); if (!/^\d{4}-\d{2}-\d{2}$/.test(birthday) || isNaN(d) || d > new Date() || d.getFullYear() < 1900) throw new Error('Неверная дата рождения'); u.birthday = birthday; }
    }
    if (name !== undefined) u.name = String(name).trim().slice(0, 32) || u.name;
    if (username !== undefined) {
      const nu = String(username).replace(/^@/, '').toLowerCase();
      if (nu !== u.username) { if (!/^[a-z0-9_]{3,32}$/.test(nu)) throw new Error('Юзернейм: a-z, 0-9, _ (3–32)'); if (usernameTaken(nu, me)) throw new Error('Юзернейм занят'); u.username = nu; }
    }
    if (bio !== undefined) u.bio = String(bio).slice(0, 140);
    if (color && /^#[0-9a-f]{6}$/i.test(color)) u.color = color;
    if (banner && /^#[0-9a-f]{6}$/i.test(banner)) u.banner = banner;
    if (removeAvatar) u.avatar = null;
    if (avatar !== undefined && avatar) { if (!AVATAR_RE.test(String(avatar)) || avatar.length > 400000) throw new Error('Неверная картинка'); u.avatar = avatar; }
    if (u.plus) {
      if (paidPrice !== undefined) u.paidPrice = Math.min(1e6, Math.max(0, Math.floor(Number(paidPrice) || 0)));
      if (activeBg && BACKGROUNDS.includes(activeBg)) u.activeBg = activeBg;
      if (secondaryUsername !== undefined) {
        const su = String(secondaryUsername).replace(/^@/, '').toLowerCase();
        if (!su) u.secondaryUsername = null;
        else if (su !== u.secondaryUsername) { if (!/^[a-z0-9_]{3,32}$/.test(su)) throw new Error('Второй юзернейм: a-z, 0-9, _ (3–32)'); if (usernameTaken(su, me)) throw new Error('Второй юзернейм занят'); u.secondaryUsername = su; }
      }
    }
    return done(u);
  });

  // ----- экономика и магазин (из RocketGram) -----
  on('login:answer', ({ id, yes }) => {
    const u = user(), a = (u.alerts || []).find(x => x.id === id); if (!a) return {};
    u.alerts = u.alerts.filter(x => x.h !== a.h); save(); io.to('u:' + me).emit('login:alert:done', { id });
    if (!yes) revokeDevice(me, a.h); // «Нет, не я!» — новое устройство отключается и должно снова вводить код
    return { revoked: !yes, hasPassword: !!u.pw };
  });
  on('call:invite', ({ userId, sdp }) => {
    const target = db.users[userId]; if (!target || userId === me || !allowedUser(target)) throw new Error('Нельзя позвонить этому пользователю');
    if (!sdp) throw new Error('Нет данных звонка');
    if (!(online.get(userId) > 0)) throw new Error('Пользователь не в сети');
    if (inCall(me)) throw new Error('Вы уже в звонке'); if (inCall(userId)) throw new Error('Абонент занят');
    const callId = uid(); calls.set(callId, { a: me, b: userId, state: 'ringing', t: Date.now() });
    io.to('u:' + userId).emit('call:incoming', { callId, from: pub(user()), sdp });
    setTimeout(() => { const c = calls.get(callId); if (c && c.state === 'ringing') endCall(callId, 'missed', c.a); }, 45000);
    return { callId };
  });
  on('call:accept', ({ callId, sdp }) => {
    const c = calls.get(callId); if (!c || c.b !== me || c.state !== 'ringing') throw new Error('Звонок уже завершён');
    c.state = 'active'; c.since = Date.now();
    io.to('u:' + me).emit('call:taken', { callId, by: socket.id }); // остальные устройства перестают звонить
    io.to('u:' + c.a).emit('call:answered', { callId, sdp });
  });
  on('call:ice', ({ callId, candidate }) => {
    const c = calls.get(callId); if (!c || (c.a !== me && c.b !== me)) return;
    io.to('u:' + (c.a === me ? c.b : c.a)).emit('call:ice', { callId, candidate });
  });
  on('call:end', ({ callId, reason }) => { const c = calls.get(callId); if (c && (c.a === me || c.b === me)) endCall(callId, reason === 'declined' ? 'declined' : 'ended', me); });
  // ----- подарки за Stars: отправить в личный чат, получатель добавляет в профиль или обменивает на Stars -----
  on('gift:send', ({ userId, nftId, text }) => {
    const u = user(), rec = db.users[userId], item = NFT_STORE.find(n => n.id === nftId);
    if (!rec || rec.id === me || !allowedUser(rec)) throw new Error('Нельзя подарить этому пользователю');
    if (!item) throw new Error('Нет такого подарка'); if (u.stars < item.price) throw new Error(`Не хватает ${item.price - u.stars} Stars`);
    u.stars -= item.price;
    const gift = { ...item, refund: Math.round(item.price * 0.87), uniqueId: Date.now() * 1000 + crypto.randomInt(1000) };
    pushMsg(getPrivate(me, userId), { id: uid(), from: me, type: 'gift', gift, text: String(text || '').trim().slice(0, 120), state: 'pending', time: Date.now(), edited: false, reactions: {}, readBy: [me] });
    return done(u);
  });
  const giftMsg = (chatId, id) => { const c = member(chatId), m = c.messages.find(x => x.id === id); if (!m || m.type !== 'gift' || m.from === me || m.state !== 'pending') throw new Error('Подарок уже обработан'); return { c, m }; };
  on('gift:accept', ({ chatId, id }) => { const { c, m } = giftMsg(chatId, id), u = user(); const { refund, ...nft } = m.gift; u.nfts.push(nft); m.state = 'saved'; toMembers(c, 'msg:update', { chatId, msg: m }); return done(u); });
  on('gift:convert', ({ chatId, id }) => { const { c, m } = giftMsg(chatId, id), u = user(); u.stars += m.gift.refund; m.state = 'converted'; toMembers(c, 'msg:update', { chatId, msg: m }); return done(u); });
  on('story:create', ({ kind, text, bg, data }) => {
    const u = user(); if (!['text', 'image'].includes(kind)) throw new Error('Тип истории?');
    text = String(text || '').trim().slice(0, 200);
    const st = { id: uid(), user: me, kind, text, bg: Math.min(STORY_BGS - 1, Math.max(0, parseInt(bg) || 0)), time: Date.now() };
    if (kind === 'image') { data = String(data || ''); if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data) || data.length > 900000) throw new Error('Неверная или слишком большая картинка'); st.data = data; }
    else if (!text) throw new Error('Напиши текст истории');
    if (liveStories().filter(x => x.user === me).length >= 20) throw new Error('Не больше 20 историй за сутки');
    db.stories.push(st); return done(u);
  });
  on('story:list', ({ userId }) => ({ stories: liveStories().filter(x => x.user === userId).sort((a, b) => a.time - b.time).map(({ id, kind, text, bg, data, time }) => ({ id, kind, text, bg, data, time })) }));
  on('story:delete', ({ id }) => { const i = db.stories.findIndex(x => x.id === id && x.user === me); if (i < 0) throw new Error('История не найдена'); db.stories.splice(i, 1); return done(user()); });
  on('devices:list', () => ({ devices: Object.entries(user().devices || {}).map(([h, r]) => ({ id: h, type: r.type || 'computer', os: r.os || '', browser: r.browser || '', ip: r.ip || '', loc: r.loc || '', last: r.last || r.t, current: h === socket.devHash })).sort((a, b) => (b.current - a.current) || (b.last - a.last)) }));
  on('devices:remove', ({ id }) => { const u = user(); if (!u.devices || !u.devices[id]) throw new Error('Устройство не найдено'); if (id === socket.devHash) throw new Error('Это текущее устройство — для выхода используйте «Выйти»'); revokeDevice(me, id); });
  on('devices:removeOthers', () => { Object.keys(user().devices || {}).filter(h => h !== socket.devHash).forEach(h => revokeDevice(me, h)); });
  on('bonus:claim', () => { const u = user(), now = Date.now(); if (now - (u.lastBonusClaim || 0) < 864e5) throw new Error('Бонус ещё недоступен'); u.stars += 25; u.grams += 5; u.lastBonusClaim = now; return done(u); });
  on('shop:plus', () => {
    const u = user(); if (u.plus) throw new Error('Уже куплено'); if (u.stars < PLUS_PRICE) throw new Error(`Нужно ${PLUS_PRICE} Stars`);
    u.stars -= PLUS_PRICE; u.plus = true;
    if (!u.secondaryUsername) { let s; do { s = 'premium_' + Math.floor(Math.random() * 999999); } while (usernameTaken(s)); u.secondaryUsername = s; }
    return done(u);
  });
  on('shop:tag', () => { const u = user(); if (u.stars < TAG_PRICE) throw new Error(`Нужно ${TAG_PRICE} Stars`); u.stars -= TAG_PRICE; u.tag = rnd(TAGS); return done(u); });
  on('shop:frame', ({ frameId, type }) => {
    const u = user(); if (!FRAMES[type] || (frameId !== 'none' && !FRAMES[type].includes(frameId))) throw new Error('Нет такой рамки');
    if (frameId !== 'none' && !u.ownedFrames.includes(frameId)) { if (u.stars < FRAME_PRICE) throw new Error(`Нужно ${FRAME_PRICE} Stars`); u.stars -= FRAME_PRICE; u.ownedFrames.push(frameId); }
    if (type === 'avatar') u.avatarFrame = frameId; else u.profileFrame = frameId;
    return done(u);
  });
  on('nft:store', () => ({ items: NFT_STORE }));
  on('nft:buy', ({ nftId }) => {
    const u = user(), item = NFT_STORE.find(n => n.id === nftId); if (!item) throw new Error('Нет такого NFT'); if (u.stars < item.price) throw new Error(`Нужно ${item.price} Stars`);
    u.stars -= item.price; u.nfts.push({ ...item, uniqueId: Date.now() * 1000 + crypto.randomInt(1000) }); return done(u);
  });
  on('nft:select', ({ uniqueId }) => {
    const u = user(), n = u.nfts.find(x => String(x.uniqueId) === String(uniqueId)); if (!n) throw new Error('NFT не найден');
    u.activeNft = (u.activeNft && String(u.activeNft.uniqueId) === String(n.uniqueId)) ? null : { ...n }; return done(u);
  });

  socket.on('disconnect', () => { const n = (online.get(me) || 1) - 1; if (n <= 0) { online.delete(me); for (const [cid, c] of [...calls]) if (c.a === me || c.b === me) endCall(cid, 'offline', me); io.emit('presence', { userId: me, online: false }); } else online.set(me, n); });
});

// ---------- команды в консоли сервера (вводи прямо в окне cmd, где запущен сервер) ----------
require('readline').createInterface({ input: process.stdin }).on('line', line => {
  const [cmd, ...rest] = line.trim().split(/\s+/), arg = rest.join(' ');
  const find = () => { const p = parseLogin(arg); const u = p && findUser(p); if (!u) console.log('Пользователь не найден: ' + arg); return u; };
  if (cmd === 'verify' || cmd === 'unverify') {
    const u = find(); if (!u) return;
    u.verified = cmd === 'verify'; save(); pushMe(u); pushPub(u);
    console.log(`${u.verified ? '✔ Галочка выдана' : 'Галочка снята'}: ${u.name} (@${u.username}${u.phone ? ', ' + u.phone : ''})`);
  } else if (cmd === 'users') {
    Object.values(db.users).forEach(u => console.log(`${u.verified ? '✔' : ' '} ${u.phone || '—'}  @${u.username}  ${u.name}`));
  } else if (cmd === 'help') {
    console.log('Команды:\n  verify <номер или @юзернейм>    выдать галочку\n  unverify <номер или @юзернейм>  снять галочку\n  users                           список пользователей');
  }
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\nПорт ${PORT} уже занят — скорее всего GitGram уже запущен в другом окне cmd.\n` +
      `Закрой то окно (или нажми в нём Ctrl+C). Если окна нет, выполни в cmd:  taskkill /IM node.exe /F\n` +
      `Два сервера с одной базой data.json запускать нельзя — данные перемешаются. Другой порт: set PORT=3001`);
    process.exit(1);
  }
  throw e;
});
server.listen(PORT, () => console.log(`GitGram запущен: http://localhost:${PORT}  (команды: help)`));
