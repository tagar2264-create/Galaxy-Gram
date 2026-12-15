const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { maxHttpBufferSize: 1e6 });
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const PUBLIC_DIR = path.join(__dirname, 'public');

const VALID_USERS = {
  '+8881488': '1234', '+1558933753': '1234', '+79223465872': '1212',
  '+97699112233': '5555', '+8801712345678': '9999'
};

const NFT_STORE = [
  { id: 'heart', name: 'Сердечко', emoji: '❤️', rarity: 'Обычный', bg: 'linear-gradient(135deg, #ff0844, #ffb199)', price: 15 },
  { id: 'bear', name: 'Мишка', emoji: '🧸', rarity: 'Обычный', bg: 'linear-gradient(135deg, #8e9eab, #eef2f3)', price: 15 },
  { id: 'gift', name: 'Подарок', emoji: '🎁', rarity: 'Обычный', bg: 'linear-gradient(135deg, #f12711, #f5af19)', price: 25 },
  { id: 'rocket', name: 'Ракета', emoji: '🚀', rarity: 'Обычный', bg: 'linear-gradient(135deg, #00c6ff, #0072ff)', price: 50 },
  { id: 'statue_moyai', name: 'Moyai Statue', emoji: '🗿', rarity: 'Мифический', bg: 'linear-gradient(135deg, #606c88, #3f4c6b)', price: 1000 },
  { id: 'statue_liberty', name: 'Liberty Statue', emoji: '🗽', rarity: 'Легендарный', bg: 'linear-gradient(135deg, #2b5876, #4e4376)', price: 2500 }
];

const FRAMES = {
  avatar: ['frame-av-1', 'frame-av-2', 'frame-av-3'],
  profile: ['frame-prof-1', 'frame-prof-2']
};
const FRAME_PRICE = 50;
const PLUS_PRICE = 100;
const BACKGROUNDS = ['default', 'galaxy', 'anime', 'samurai', 'japan'];
const TAGS = ['GOD', 'ALPHA', 'PRO', 'NINJA', 'BOSS', 'KING'];
const STICKER_RE = /^\/stickers\/[1-9]\d{0,2}\.png$/;
const MAX_MESSAGES = 20000;

app.use(express.json({ limit: '2mb' }));
app.use(express.static(PUBLIC_DIR));

/* ===================== ХРАНИЛИЩЕ ===================== */

function hashPw(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  return 'scrypt$' + salt + '$' + crypto.scryptSync(String(pw), salt, 32).toString('hex');
}
function checkPw(pw, stored) {
  if (!stored) return true;
  if (!stored.startsWith('scrypt$')) return String(pw) === stored;
  const [, salt, hash] = stored.split('$');
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(String(pw), salt, 32);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function defaultData() {
  return { messages: [], users: {}, sessions: {}, chats: [], generatedNumbers: {} };
}

function loadData() {
  if (!fs.existsSync(DATA_FILE)) return defaultData();
  let data;
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8').replace(/^\uFEFF/, '');
    data = JSON.parse(raw);
  } catch (e) {
    // Не затираем повреждённый файл молча — сохраняем копию
    const backup = DATA_FILE + '.broken-' + Date.now();
    try { fs.copyFileSync(DATA_FILE, backup); } catch (_) {}
    console.error('data.json повреждён, копия сохранена в', backup);
    return defaultData();
  }

  if (!Array.isArray(data.messages)) data.messages = [];
  if (!data.users || typeof data.users !== 'object') data.users = {};
  if (!data.sessions || typeof data.sessions !== 'object') data.sessions = {};
  if (data.generatedNumbers) Object.assign(VALID_USERS, data.generatedNumbers);

  if (!Array.isArray(data.chats) || data.chats.length === 0) {
    data.chats = [
      { id: 'general', name: 'Общий чат', username: '@general', type: 'group', creatorId: 'system', admins: [] },
      { id: 'news', name: 'RocketGram News', username: '@news', type: 'channel', creatorId: 'system', verified: true, admins: [] }
    ];
  }
  data.chats.forEach(c => { if (!Array.isArray(c.admins)) c.admins = []; });

  // В сообщениях раньше хранился весь аватар (base64) — это раздувало data.json
  data.messages.forEach(m => { if (m.user) delete m.user.avatar; });

  Object.values(data.users).forEach(u => {
    if (!u.username) u.username = '@user_' + Math.floor(Math.random() * 100000);
    if (u.rocketPlus === undefined) u.rocketPlus = false;
    if (u.paidMessagesPrice === undefined) u.paidMessagesPrice = 0;
    if (u.activeBg === undefined) u.activeBg = 'default';
    if (u.tag === undefined) u.tag = null;
    if (!Array.isArray(u.nfts)) u.nfts = [];
    if (!Array.isArray(u.trustedDevices)) u.trustedDevices = [];
    if (u.avatarFrame === undefined) u.avatarFrame = 'none';
    if (u.profileFrame === undefined) u.profileFrame = 'none';
    delete u.activeFrame;
    if (!Array.isArray(u.ownedFrames)) u.ownedFrames = [];
    [u.avatarFrame, u.profileFrame].forEach(f => { if (f && f !== 'none' && !u.ownedFrames.includes(f)) u.ownedFrames.push(f); });
    if (u.cloudPassword && !u.cloudPassword.startsWith('scrypt$')) u.cloudPassword = hashPw(u.cloudPassword);
    if (u.phone === '+8881488' && u.rocketPlus && !u.secondaryUsername) u.secondaryUsername = '@porno';
  });
  return data;
}

const db = loadData();

let saveTimer = null;
function writeNow() {
  try {
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(db));
    fs.renameSync(tmp, DATA_FILE);
  } catch (e) { console.error('Ошибка сохранения:', e.message); }
}
function saveData() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => { saveTimer = null; writeNow(); }, 200);
}
writeNow(); // сразу сохраняем миграцию
['SIGINT', 'SIGTERM'].forEach(sig => process.on(sig, () => { writeNow(); process.exit(0); }));

/* ===================== ХЕЛПЕРЫ ===================== */

function sanitizeUser(u) {
  const { cloudPassword, trustedDevices, ...rest } = u;
  return { ...rest, hasCloudPassword: !!cloudPassword };
}
function publicUser(u) {
  return {
    id: u.id, name: u.name, username: u.username, secondaryUsername: u.secondaryUsername || null,
    avatar: u.avatar, bio: u.bio, activeNft: u.activeNft || null, tag: u.tag,
    avatarFrame: u.avatarFrame, profileFrame: u.profileFrame, rocketPlus: !!u.rocketPlus
  };
}
function findUserById(id) { return Object.values(db.users).find(u => u.id === id); }

function serializeChat(chat, viewer) {
  const out = { ...chat };
  if (chat.type === 'private' && Array.isArray(chat.members)) {
    const peer = findUserById(chat.members.find(id => id !== viewer.id));
    if (peer) { out.title = peer.name; out.peerId = peer.id; out.peerAvatar = peer.avatar; }
  }
  return out;
}
function canAccess(user, chat) {
  return chat.type !== 'private' || (Array.isArray(chat.members) && chat.members.includes(user.id));
}
function isChatAdmin(user, chat) {
  return chat.creatorId === user.id || (chat.admins || []).includes(user.id);
}
function canPost(user, chat) {
  if (!canAccess(user, chat)) return false;
  if (chat.type === 'channel') return isChatAdmin(user, chat);
  return true;
}

const USERNAME_RE = /^@[A-Za-z0-9_]{3,32}$/;
function normUsername(s) { s = String(s || '').trim(); return s.startsWith('@') ? s : '@' + s; }
function usernameTaken(name, exceptUserId, exceptChatId) {
  const n = name.toLowerCase();
  const byUser = Object.values(db.users).some(u =>
    u.id !== exceptUserId && ((u.username || '').toLowerCase() === n || (u.secondaryUsername || '').toLowerCase() === n));
  const byChat = db.chats.some(c => c.id !== exceptChatId && c.username && c.username.toLowerCase() === n);
  return byUser || byChat;
}
function validAvatar(a) {
  if (typeof a !== 'string') return false;
  if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(a)) return a.length < 700000;
  return a.length >= 1 && a.length <= 2;
}
function fail(res, msg, code = 400) { return res.status(code).json({ error: msg }); }

function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '') || null;
  const phone = token && db.sessions[token];
  const user = phone && db.users[phone];
  if (!user) return fail(res, 'Сессия истекла', 401);
  req.user = user; req.token = token;
  next();
}

const loginAttempts = new Map();
function tooManyAttempts(key) {
  const now = Date.now();
  const arr = (loginAttempts.get(key) || []).filter(t => now - t < 10 * 60 * 1000);
  loginAttempts.set(key, arr);
  return arr.length >= 10;
}
function noteFail(key) { const a = loginAttempts.get(key) || []; a.push(Date.now()); loginAttempts.set(key, a); }

/* ===================== АВТОРИЗАЦИЯ ===================== */

app.post('/api/login', (req, res) => {
  const { phone, code, name, deviceId, cloudPassword } = req.body || {};
  const key = req.ip + '|' + phone;
  if (tooManyAttempts(key)) return fail(res, 'Слишком много попыток. Подождите 10 минут.', 429);
  if (!VALID_USERS[phone] || VALID_USERS[phone] !== code) { noteFail(key); return fail(res, 'Неверный номер или код', 401); }

  let user = db.users[phone];
  let isNewUser = false;
  if (!user) {
    isNewUser = true;
    const cleanName = String(name || 'Гость').trim().slice(0, 32) || 'Гость';
    user = {
      id: crypto.randomBytes(8).toString('hex'), phone, name: cleanName,
      username: '@user_' + Math.floor(Math.random() * 100000), secondaryUsername: null,
      avatar: cleanName.charAt(0).toUpperCase(), bio: 'RocketGram User', nfts: [], activeNft: null,
      stars: 1000, grams: 500, cloudPassword: null, trustedDevices: [], lastBonusClaim: 0,
      rocketPlus: false, paidMessagesPrice: 0, activeBg: 'default',
      avatarFrame: 'none', profileFrame: 'none', ownedFrames: [], tag: null
    };
    db.users[phone] = user;
  }

  const dev = typeof deviceId === 'string' ? deviceId.slice(0, 64) : '';
  if (user.cloudPassword && !user.trustedDevices.includes(dev)) {
    if (!cloudPassword) return res.json({ requirePassword: true });
    if (!checkPw(cloudPassword, user.cloudPassword)) { noteFail(key); return fail(res, 'Неверный облачный пароль', 401); }
  }
  if (dev && !user.trustedDevices.includes(dev)) user.trustedDevices.push(dev);

  // не больше 10 активных сессий на пользователя
  const mine = Object.keys(db.sessions).filter(t => db.sessions[t] === phone);
  while (mine.length >= 10) delete db.sessions[mine.shift()];

  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = phone; saveData();
  res.json({ token, user: sanitizeUser(user), isNewUser });
});

app.post('/api/logout', auth, (req, res) => {
  delete db.sessions[req.token]; saveData();
  res.json({ ok: true });
});

app.get('/api/me', auth, (req, res) => res.json({ user: sanitizeUser(req.user) }));

/* ===================== ПРОФИЛЬ ===================== */

app.post('/api/user/update', auth, (req, res) => {
  const u = req.user; const b = req.body || {};

  if (b.name !== undefined) {
    const n = String(b.name).trim().slice(0, 32);
    if (!n) return fail(res, 'Имя не может быть пустым');
    u.name = n;
  }
  if (b.bio !== undefined) u.bio = String(b.bio).trim().slice(0, 140);

  if (b.username !== undefined && String(b.username).trim() !== '') {
    const un = normUsername(b.username);
    if (un.toLowerCase() !== (u.username || '').toLowerCase()) {
      if (!USERNAME_RE.test(un)) return fail(res, 'Юзернейм: 3–32 символа, латиница, цифры и _');
      if (usernameTaken(un, u.id)) return fail(res, 'Этот юзернейм уже занят');
    }
    u.username = un;
  }

  if (b.avatar !== undefined) {
    if (!validAvatar(b.avatar)) return fail(res, 'Неподходящая картинка (до ~500 КБ, png/jpg/webp/gif)');
    u.avatar = b.avatar;
  }

  if (b.cloudPassword !== undefined) {
    const pw = String(b.cloudPassword).trim();
    if (pw === '') u.cloudPassword = null;
    else if (pw.length > 64) return fail(res, 'Пароль слишком длинный');
    else { u.cloudPassword = hashPw(pw); u.trustedDevices = []; }
  }

  if (u.rocketPlus) {
    if (b.paidMessagesPrice !== undefined) {
      const p = Math.floor(Number(b.paidMessagesPrice));
      u.paidMessagesPrice = Number.isFinite(p) ? Math.min(Math.max(p, 0), 100000) : 0;
    }
    if (b.activeBg !== undefined) {
      if (!BACKGROUNDS.includes(b.activeBg)) return fail(res, 'Неизвестный фон');
      u.activeBg = b.activeBg;
    }
    if (b.secondaryUsername !== undefined && String(b.secondaryUsername).trim() !== '') {
      const su = normUsername(b.secondaryUsername);
      if (su.toLowerCase() !== (u.secondaryUsername || '').toLowerCase()) {
        if (!USERNAME_RE.test(su)) return fail(res, 'Второй юзернейм: 3–32 символа, латиница, цифры и _');
        if (usernameTaken(su, u.id)) return fail(res, 'Второй юзернейм уже занят');
      }
      u.secondaryUsername = su;
    }
  }

  saveData(); res.json({ user: sanitizeUser(u) });
});

app.post('/api/user/buy-frame', auth, (req, res) => {
  const u = req.user; const { frameId, type } = req.body || {};
  if (!FRAMES[type] || !FRAMES[type].includes(frameId)) return fail(res, 'Неизвестная рамка');
  let charged = false;
  if (!u.ownedFrames.includes(frameId)) {
    if (u.stars < FRAME_PRICE) return fail(res, `Нужно ${FRAME_PRICE} Stars`);
    u.stars -= FRAME_PRICE; u.ownedFrames.push(frameId); charged = true;
  }
  if (type === 'avatar') u.avatarFrame = frameId; else u.profileFrame = frameId;
  saveData(); res.json({ user: sanitizeUser(u), charged });
});

app.post('/api/user/select-frame', auth, (req, res) => {
  const u = req.user; const { frameId, type } = req.body || {};
  if (type !== 'avatar' && type !== 'profile') return fail(res, 'Неизвестный тип рамки');
  if (frameId !== 'none' && (!FRAMES[type].includes(frameId) || !u.ownedFrames.includes(frameId))) return fail(res, 'Эта рамка не куплена');
  if (type === 'avatar') u.avatarFrame = frameId; else u.profileFrame = frameId;
  saveData(); res.json({ user: sanitizeUser(u) });
});

app.post('/api/user/buy-plus', auth, (req, res) => {
  const u = req.user;
  if (u.rocketPlus) return fail(res, 'У вас уже есть RocketPlus');
  if (u.stars < PLUS_PRICE) return fail(res, `Недостаточно Stars (нужно ${PLUS_PRICE})`);
  u.stars -= PLUS_PRICE; u.rocketPlus = true;
  if (!u.secondaryUsername) {
    if (u.phone === '+8881488' && !usernameTaken('@porno', u.id)) u.secondaryUsername = '@porno';
    else { let s; do { s = '@premium_' + Math.floor(Math.random() * 999999); } while (usernameTaken(s, u.id)); u.secondaryUsername = s; }
  }
  saveData(); res.json({ user: sanitizeUser(u), message: 'Добро пожаловать в RocketPlus!' });
});

app.post('/api/user/buy-item', auth, (req, res) => {
  const u = req.user; const { itemType } = req.body || {};
  if (itemType !== 'tag') return fail(res, 'Неизвестный товар');
  if (u.stars < 50) return fail(res, 'Нужно 50 Stars');
  u.stars -= 50; u.tag = TAGS[Math.floor(Math.random() * TAGS.length)];
  saveData(); res.json({ user: sanitizeUser(u) });
});

app.get('/api/users/:id', auth, (req, res) => {
  const user = findUserById(req.params.id);
  if (!user) return fail(res, 'Не найден', 404);
  res.json({ user: publicUser(user) });
});

app.post('/api/claim-bonus', auth, (req, res) => {
  const u = req.user; const now = Date.now();
  if (now - (u.lastBonusClaim || 0) < 24 * 60 * 60 * 1000) return fail(res, 'Бонус ещё не готов');
  u.stars += 25; u.grams += 5; u.lastBonusClaim = now;
  saveData(); res.json({ user: sanitizeUser(u) });
});

/* ===================== NFT ===================== */

app.get('/api/nft/store', auth, (req, res) => res.json({ items: NFT_STORE }));

app.post('/api/nft/buy', auth, (req, res) => {
  const u = req.user; const nft = NFT_STORE.find(n => n.id === (req.body || {}).nftId);
  if (!nft) return fail(res, 'Нет такого NFT');
  if (u.stars < nft.price) return fail(res, 'Недостаточно Stars');
  u.stars -= nft.price;
  u.nfts.push({ ...nft, uniqueId: Date.now() * 1000 + Math.floor(Math.random() * 1000) });
  saveData(); res.json({ user: sanitizeUser(u) });
});

app.post('/api/nft/select', auth, (req, res) => {
  const u = req.user; const { uniqueId } = req.body || {};
  if (uniqueId === null || uniqueId === undefined) u.activeNft = null;
  else {
    const n = u.nfts.find(x => x.uniqueId === uniqueId);
    if (!n) return fail(res, 'У вас нет этого NFT');
    u.activeNft = n;
  }
  saveData(); res.json({ user: sanitizeUser(u) });
});

/* ===================== ЧАТЫ ===================== */

app.get('/api/chats', auth, (req, res) => {
  const chats = db.chats.filter(c => canAccess(req.user, c)).map(c => serializeChat(c, req.user));
  res.json({ chats });
});

function broadcastChat(event, chat) {
  if (chat.type === 'private') {
    (chat.members || []).forEach(id => {
      const u = findUserById(id);
      if (u) io.to('user:' + id).emit(event, serializeChat(chat, u));
    });
  } else {
    io.emit(event, chat);
  }
}

app.post('/api/chats/dm', auth, (req, res) => {
  const user = req.user; const targetId = (req.body || {}).targetId;
  if (!targetId || targetId === user.id || !findUserById(targetId)) return fail(res, 'Пользователь не найден');
  const dmId = 'dm_' + [user.id, targetId].sort().join('_');
  let chat = db.chats.find(c => c.id === dmId);
  if (!chat) {
    chat = { id: dmId, name: 'Личный чат', type: 'private', members: [user.id, targetId], creatorId: user.id, admins: [] };
    db.chats.push(chat); saveData(); broadcastChat('chat:created', chat);
  }
  res.json({ chat: serializeChat(chat, user) });
});

app.post('/api/chats/create', auth, (req, res) => {
  const user = req.user; const { name, type, username } = req.body || {};
  const cleanName = String(name || '').trim().slice(0, 40);
  if (!cleanName) return fail(res, 'Введите название');
  let uname = null;
  if (username && String(username).trim()) {
    uname = normUsername(username);
    if (!USERNAME_RE.test(uname)) return fail(res, 'Юзернейм: 3–32 символа, латиница, цифры и _');
    if (usernameTaken(uname)) return fail(res, 'Этот юзернейм уже занят');
  }
  const chat = { id: crypto.randomBytes(6).toString('hex'), name: cleanName, username: uname, type: type === 'channel' ? 'channel' : 'group', creatorId: user.id, admins: [] };
  db.chats.push(chat); saveData(); broadcastChat('chat:created', chat);
  res.json({ chat });
});

app.post('/api/chats/:id/rename', auth, (req, res) => {
  const chat = db.chats.find(c => c.id === req.params.id);
  if (!chat || chat.type === 'private') return fail(res, 'Чат не найден', 404);
  if (!isChatAdmin(req.user, chat)) return fail(res, 'Нет прав', 403);
  const n = String((req.body || {}).name || '').trim().slice(0, 40);
  if (!n) return fail(res, 'Введите название');
  chat.name = n; saveData(); broadcastChat('chat:updated', chat);
  res.json({ chat });
});

app.get('/api/search', auth, (req, res) => {
  const q = String(req.query.q || '').toLowerCase().replace(/^@/, '').trim();
  if (!q) return res.json({ users: [], chats: [] });
  const users = Object.values(db.users).filter(u => {
    if (u.id === req.user.id) return false;
    const names = [u.username, u.secondaryUsername].filter(Boolean).map(s => s.toLowerCase().replace(/^@/, ''));
    return names.some(s => s.includes(q)) || (u.name || '').toLowerCase().includes(q);
  }).slice(0, 20).map(publicUser);
  const chats = db.chats.filter(c => c.type !== 'private' &&
    ((c.username && c.username.toLowerCase().includes('@' + q)) || c.name.toLowerCase().includes(q))).slice(0, 20);
  res.json({ users, chats });
});

app.use('/api', (req, res) => fail(res, 'Не найдено', 404));
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return next(err);
  fail(res, 'Ошибка сервера', 500);
});

/* ===================== SOCKET.IO ===================== */

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  const phone = token && db.sessions[token];
  const user = phone && db.users[phone];
  if (!user) return next(new Error('unauthorized'));
  socket.user = user; next();
});

io.on('connection', (socket) => {
  socket.join('user:' + socket.user.id);

  socket.on('join:chat', (chatId) => {
    const chat = db.chats.find(c => c.id === chatId);
    if (!chat || !canAccess(socket.user, chat)) return;
    socket.rooms.forEach(room => { if (room.startsWith('chat:')) socket.leave(room); });
    socket.join('chat:' + chatId);
    socket.emit('history', { chatId, messages: db.messages.filter(m => m.chatId === chatId).slice(-200) });
  });

  socket.on('message:send', (payload) => {
    const { text, chatId, isSticker } = payload || {};
    const chat = db.chats.find(c => c.id === chatId);
    if (!chat || typeof text !== 'string') return;
    const clean = isSticker ? text : text.trim().slice(0, 4000);
    if (!clean) return;
    if (!canPost(socket.user, chat)) return socket.emit('error:msg', 'Вы не можете писать в этот чат');
    if (isSticker && (!STICKER_RE.test(clean) || !fs.existsSync(path.join(PUBLIC_DIR, clean)))) return;

    let recipient = null;
    if (chat.type === 'private') {
      recipient = findUserById(chat.members.find(id => id !== socket.user.id));
      const price = recipient && recipient.rocketPlus ? recipient.paidMessagesPrice : 0;
      if (price > 0) {
        if (socket.user.stars < price) return socket.emit('error:paid', `У вас нет ${price} ⭐ для отправки сообщения.`);
        socket.user.stars -= price; recipient.stars += price;
        socket.emit('update:me', sanitizeUser(socket.user));
        io.to('user:' + recipient.id).emit('update:me', sanitizeUser(recipient));
      }
    }

    const msg = {
      id: crypto.randomBytes(8).toString('hex'), chatId, text: clean, isSticker: !!isSticker, ts: Date.now(),
      user: { id: socket.user.id, name: socket.user.name }
    };
    db.messages.push(msg);
    if (db.messages.length > MAX_MESSAGES) db.messages.splice(0, db.messages.length - MAX_MESSAGES);
    saveData();

    io.to('chat:' + chatId).emit('message:new', msg);
    // уведомление тем, кто сейчас смотрит другой чат
    if (chat.type === 'private') {
      if (recipient) io.to('user:' + recipient.id).except('chat:' + chatId).emit('message:notify', msg);
    } else {
      io.except('chat:' + chatId).emit('message:notify', msg);
    }
  });
});

server.listen(PORT, () => console.log(`RocketGram: http://localhost:${PORT}`));
