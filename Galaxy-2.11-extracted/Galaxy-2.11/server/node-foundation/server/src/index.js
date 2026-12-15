import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { q, one, isMember, getUser, pub, userOf, h, uid } from './db.js';
import { hashPassword, verifyPassword, createToken, readToken, requireAuth } from './auth.js';
import chatRouter from './chat.js';

const app = express();
const server = http.createServer(app);
const port = Number(process.env.PORT || 3000);
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';
const io = new Server(server, { cors: { origin: allowedOrigin, methods: ['GET', 'POST'] } });
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '3mb' }));

app.get('/api/health', h(async (_req, res) => { await q('SELECT 1'); res.json({ ok: true, service: 'Galaxy API', version: '2.6', realtime: true, database: 'postgres' }); }));
app.post('/api/devices/register', requireAuth, h(async (req, res) => {
  const platform = String(req.body?.platform || '');
  const token = String(req.body?.token || '').trim();
  if (!['android', 'ios', 'web'].includes(platform) || token.length < 8 || token.length > 4096) return res.status(400).json({ error: 'Неверная платформа или push-токен' });
  await q(`INSERT INTO push_devices (user_id,platform,token) VALUES ($1,$2,$3)
    ON CONFLICT (token) DO UPDATE SET user_id=EXCLUDED.user_id, platform=EXCLUDED.platform, updated_at=now()`, [uid(req), platform, token]);
  res.status(201).json({ ok: true, registered: true, delivery: 'pending-provider-credentials' });
}));
app.delete('/api/devices/register', requireAuth, h(async (req, res) => {
  await q('DELETE FROM push_devices WHERE user_id=$1 AND token=$2', [uid(req), String(req.body?.token || '').trim()]);
  res.json({ ok: true });
}));
// --- аккаунты ---
app.post('/api/auth/register', h(async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const displayName = String(req.body?.displayName || username).trim();
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: 'Ник: 3–24 символа, латиница, цифры и _' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Пароль должен содержать от 8 до 128 символов' });
  if (displayName.length < 1 || displayName.length > 32) return res.status(400).json({ error: 'Имя должно содержать от 1 до 32 символов' });
  const hash = await hashPassword(password);
  const color = ['#8b5cf6', '#6366f1', '#ec4899', '#06b6d4', '#14b8a6'][Math.floor(Math.random() * 5)];
  try {
    const r = await one('INSERT INTO users (username,password_hash,display_name,avatar_color) VALUES ($1,$2,$3,$4) RETURNING id', [username, hash, displayName, color]);
    const user = await getUser(r.id);
    res.status(201).json({ token: createToken(user), user: pub(user) });
  } catch (e) {
    if (e.code === '23505') return res.status(409).json({ error: 'Этот ник уже занят' });
    throw e;
  }
}));
app.post('/api/auth/login', h(async (req, res) => {
  const username = String(req.body?.username || '').trim();
  const password = String(req.body?.password || '');
  const rec = await one('SELECT * FROM users WHERE lower(username)=lower($1)', [username]);
  if (!rec || !(await verifyPassword(password, rec.password_hash))) return res.status(401).json({ error: 'Неверный ник или пароль' });
  const user = await getUser(rec.id);
  res.json({ token: createToken(user), user: pub(user) });
}));
app.get('/api/me', requireAuth, h(async (req, res) => {
  const user = await getUser(uid(req));
  if (!user) return res.status(404).json({ error: 'Аккаунт не найден' });
  res.json({ user: pub(user) });
}));
app.patch('/api/me/profile', requireAuth, h(async (req, res) => {
  const displayName = String(req.body?.displayName ?? '').trim();
  const bio = String(req.body?.bio ?? '').trim();
  const avatarFrame = String(req.body?.avatarFrame ?? 'none');
  const allowedFrames = new Set(['none', 'av-1', 'av-2', 'av-3']);
  if (displayName.length < 1 || displayName.length > 32) return res.status(400).json({ error: 'Имя должно содержать от 1 до 32 символов' });
  if (bio.length > 160) return res.status(400).json({ error: 'Описание не должно превышать 160 символов' });
  if (!allowedFrames.has(avatarFrame)) return res.status(400).json({ error: 'Неизвестная рамка аватара' });
  let avatarData;
  if (Object.prototype.hasOwnProperty.call(req.body || {}, 'avatarData')) {
    avatarData = req.body.avatarData;
    if (avatarData !== null && (typeof avatarData !== 'string' || avatarData.length > 2_000_000 || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(avatarData))) {
      return res.status(400).json({ error: 'Аватар должен быть PNG, JPG или WebP размером до 1,5 МБ' });
    }
  }
  const userId = uid(req);
  if (avatarData === undefined) {
    await q('UPDATE users SET display_name=$1, bio=$2, avatar_frame=$3 WHERE id=$4', [displayName, bio, avatarFrame, userId]);
  } else {
    await q('UPDATE users SET display_name=$1, bio=$2, avatar_frame=$3, avatar_data=$4 WHERE id=$5', [displayName, bio, avatarFrame, avatarData, userId]);
  }
  const user = await getUser(userId);
  res.json({ user: pub(user) });
}));
app.get('/api/users', requireAuth, h(async (_req, res) => {
  const { rows } = await q('SELECT id, username, display_name, avatar_color, bio, avatar_frame FROM users ORDER BY lower(display_name) LIMIT 100');
  res.json({ users: rows.map(pub) });
}));

// --- общий чат ---
app.get('/api/messages', requireAuth, h(async (req, res) => {
  const before = Number(req.query.before) || 2147483647;
  const { rows } = await q(`SELECT m.id, m.body, m.created_at, u.id AS user_id, u.username, u.display_name, u.avatar_color, u.avatar_data, u.avatar_frame
    FROM messages m JOIN users u ON u.id=m.user_id WHERE m.id<$1 ORDER BY m.id DESC LIMIT 60`, [before]);
  res.json({ messages: rows.reverse().map(m => ({ id: m.id, body: m.body, createdAt: m.created_at, user: userOf(m) })) });
}));

app.use('/api', chatRouter);
app.use('/api', (_req, res) => res.status(404).json({ error: 'Не найдено' }));

// Готовый клиент (npm run build -> dist) отдаётся тем же сервером
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}
app.use((err, _req, res, _next) => { console.error(err); res.status(500).json({ error: 'Ошибка сервера' }); });

// --- realtime ---
io.use((socket, next) => {
  try {
    const t = socket.handshake.auth?.token;
    if (!t) return next(new Error('Требуется авторизация'));
    socket.user = readToken(t); next();
  } catch { next(new Error('Недействительная сессия')); }
});
io.on('connection', socket => {
  const userId = Number(socket.user.sub);
  const safe = fn => async (...a) => { try { await fn(...a); } catch (e) { console.error(e); } };
  socket.on('conversation:join', safe(async cid => {
    const id = Number(cid);
    if (Number.isSafeInteger(id) && id > 0 && (await isMember(id, userId))) socket.join(`conversation:${id}`);
  }));
  socket.on('conversation:leave', cid => socket.leave(`conversation:${Number(cid)}`));
  socket.on('conversation:message:send', safe(async payload => {
    const cid = Number(payload?.conversationId), body = String(payload?.body || '').trim();
    if (!Number.isSafeInteger(cid) || !(await isMember(cid, userId))) return socket.emit('message:error', 'Нет доступа к чату');
    if (!body || body.length > 4000) return socket.emit('message:error', 'Сообщение должно содержать от 1 до 4000 символов');
    const r = await one('INSERT INTO conversation_messages (conversation_id,sender_id,body) VALUES ($1,$2,$3) RETURNING id', [cid, userId, body]);
    const m = await one(`SELECT m.id,m.body,m.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_color,u.avatar_data,u.avatar_frame
      FROM conversation_messages m JOIN users u ON u.id=m.sender_id WHERE m.id=$1`, [r.id]);
    io.to(`conversation:${cid}`).emit('conversation:message:new', { id: m.id, body: m.body, createdAt: m.created_at, conversationId: cid, user: userOf(m) });
  }));
  socket.on('message:send', safe(async payload => {
    const body = String(payload?.body || '').trim();
    if (!body || body.length > 4000) return socket.emit('message:error', 'Сообщение должно содержать от 1 до 4000 символов');
    const user = await getUser(userId);
    if (!user) return;
    const m = await one('INSERT INTO messages (user_id,body) VALUES ($1,$2) RETURNING id, created_at', [userId, body]);
    io.emit('message:new', { id: m.id, body, createdAt: m.created_at, user: pub(user) });
  }));
});

server.listen(port, '0.0.0.0', () => console.log(`Galaxy API listening on ${port}`));
