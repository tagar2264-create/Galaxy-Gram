import { Router } from 'express';
import { pool, q, one, isMember, h, uid, userOf, pub } from './db.js';
import { requireAuth } from './auth.js';
import { notifyConversationMembers } from './push.js';

const conv = Router();
conv.use(requireAuth);
conv.get('/conversations', h(async (req, res) => {
  const { rows } = await q(`SELECT c.id, c.type, c.title, c.owner_id, c.created_at,
    (SELECT body FROM conversation_messages m WHERE m.conversation_id=c.id AND m.deleted_at IS NULL ORDER BY m.id DESC LIMIT 1) AS last_message,
    (SELECT COUNT(*)::int FROM conversation_members cm WHERE cm.conversation_id=c.id) AS member_count
    FROM conversations c JOIN conversation_members mine ON mine.conversation_id=c.id
    WHERE mine.user_id=$1 ORDER BY c.id DESC`, [uid(req)]);
  res.json({ conversations: rows });
}));
conv.post('/conversations', h(async (req, res) => {
  const userId = uid(req);
  const type = String(req.body?.type || 'group');
  const title = String(req.body?.title || '').trim();
  const rawIds = Array.isArray(req.body?.memberIds) ? req.body.memberIds : [];
  if (!['direct', 'group', 'channel'].includes(type)) return res.status(400).json({ error: 'Недопустимый тип чата' });
  if (type !== 'direct' && (title.length < 1 || title.length > 80)) return res.status(400).json({ error: 'Название должно содержать от 1 до 80 символов' });
  const ids = [...new Set([userId, ...rawIds.map(Number).filter(n => Number.isSafeInteger(n) && n > 0 && n < 2147483647)])];
  if (type === 'direct' && ids.length !== 2) return res.status(400).json({ error: 'Для личного чата нужен ровно один собеседник' });
  const found = await q('SELECT id FROM users WHERE id = ANY($1::int[])', [ids]);
  if (found.rows.length !== ids.length) return res.status(400).json({ error: 'Один или несколько пользователей не найдены' });
  if (type === 'direct') {
    const other = ids.find(i => i !== userId);
    const ex = await one(`SELECT c.id FROM conversations c
      JOIN conversation_members a ON a.conversation_id=c.id AND a.user_id=$1
      JOIN conversation_members b ON b.conversation_id=c.id AND b.user_id=$2
      WHERE c.type='direct' AND (SELECT COUNT(*) FROM conversation_members x WHERE x.conversation_id=c.id)=2 LIMIT 1`, [userId, other]);
    if (ex) return res.status(200).json({ conversation: await one('SELECT * FROM conversations WHERE id=$1', [ex.id]), existing: true });
  }
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await c.query('INSERT INTO conversations (type,title,owner_id) VALUES ($1,$2,$3) RETURNING *', [type, type === 'direct' ? null : title, userId]);
    for (const m of ids) await c.query('INSERT INTO conversation_members (conversation_id,user_id,role) VALUES ($1,$2,$3)', [r.rows[0].id, m, m === userId ? 'owner' : 'member']);
    await c.query('COMMIT');
    res.status(201).json({ conversation: r.rows[0] });
  } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
}));
conv.get('/conversations/:id/members', h(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || !(await isMember(id, uid(req)))) return res.status(403).json({ error: 'Нет доступа к этому чату' });
  const { rows } = await q(`SELECT u.id,u.username,u.display_name,u.avatar_color,u.bio,u.avatar_frame,cm.role,cm.joined_at
    FROM conversation_members cm JOIN users u ON u.id=cm.user_id WHERE cm.conversation_id=$1 ORDER BY cm.joined_at`, [id]);
  res.json({ members: rows.map(m => ({ ...pub(m), role: m.role, joinedAt: m.joined_at })) });
}));
conv.get('/conversations/:id/messages', h(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isSafeInteger(id) || !(await isMember(id, uid(req)))) return res.status(403).json({ error: 'Нет доступа к этому чату' });
  const before = Number(req.query.before) || 2147483647;
  const { rows } = await q(`SELECT m.id,m.body,m.reply_to_id,m.edited_at,m.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_color,u.avatar_data,u.avatar_frame
    FROM conversation_messages m JOIN users u ON u.id=m.sender_id
    WHERE m.conversation_id=$1 AND m.id<$2 AND m.deleted_at IS NULL ORDER BY m.id DESC LIMIT 50`, [id, before]);
  res.json({ messages: rows.reverse().map(m => ({ id: m.id, body: m.body, replyToId: m.reply_to_id, editedAt: m.edited_at, createdAt: m.created_at, user: userOf(m) })) });
}));
conv.post('/conversations/:id/messages', h(async (req, res) => {
  const id = Number(req.params.id), userId = uid(req);
  if (!Number.isSafeInteger(id) || !(await isMember(id, userId))) return res.status(403).json({ error: 'Нет доступа к этому чату' });
  const body = String(req.body?.body || '').trim();
  const replyToId = req.body?.replyToId == null ? null : Number(req.body.replyToId);
  if (!body || body.length > 4000) return res.status(400).json({ error: 'Сообщение должно содержать от 1 до 4000 символов' });
  if (replyToId != null && !(await one('SELECT 1 FROM conversation_messages WHERE id=$1 AND conversation_id=$2 AND deleted_at IS NULL', [replyToId, id]))) return res.status(400).json({ error: 'Сообщение для ответа не найдено' });
  const r = await one('INSERT INTO conversation_messages (conversation_id,sender_id,body,reply_to_id) VALUES ($1,$2,$3,$4) RETURNING id', [id, userId, body, replyToId]);
  const m = await one(`SELECT m.id,m.body,m.reply_to_id,m.created_at,u.id AS user_id,u.username,u.display_name,u.avatar_color,u.avatar_data,u.avatar_frame
    FROM conversation_messages m JOIN users u ON u.id=m.sender_id WHERE m.id=$1`, [r.id]);
  void notifyConversationMembers(id, userId);
  res.status(201).json({ message: { id: m.id, body: m.body, replyToId: m.reply_to_id, createdAt: m.created_at, user: userOf(m) } });
}));
conv.put('/messages/:id', h(async (req, res) => {
  const id = Number(req.params.id), userId = uid(req), body = String(req.body?.body || '').trim();
  const row = await one('SELECT * FROM conversation_messages WHERE id=$1', [id]);
  if (!row || !(await isMember(row.conversation_id, userId))) return res.status(404).json({ error: 'Сообщение не найдено' });
  if (row.sender_id !== userId) return res.status(403).json({ error: 'Можно редактировать только свои сообщения' });
  if (!body || body.length > 4000) return res.status(400).json({ error: 'Сообщение должно содержать от 1 до 4000 символов' });
  await q('UPDATE conversation_messages SET body=$1, edited_at=now() WHERE id=$2', [body, id]);
  res.json({ ok: true, id, body });
}));
conv.delete('/messages/:id', h(async (req, res) => {
  const id = Number(req.params.id), userId = uid(req);
  const row = await one('SELECT * FROM conversation_messages WHERE id=$1', [id]);
  if (!row) return res.status(404).json({ error: 'Сообщение не найдено' });
  if (row.sender_id !== userId) return res.status(403).json({ error: 'Можно удалять только свои сообщения' });
  await q("UPDATE conversation_messages SET deleted_at=now(), body='Сообщение удалено' WHERE id=$1", [id]);
  res.json({ ok: true, id });
}));
const visibleMsg = async (id, userId) => {
  const m = await one('SELECT conversation_id FROM conversation_messages WHERE id=$1 AND deleted_at IS NULL', [id]);
  return m && (await isMember(m.conversation_id, userId));
};
conv.post('/messages/:id/reactions', h(async (req, res) => {
  const id = Number(req.params.id), emoji = String(req.body?.emoji || '').trim();
  if (!(await visibleMsg(id, uid(req)))) return res.status(404).json({ error: 'Сообщение не найдено' });
  if (!emoji || emoji.length > 32) return res.status(400).json({ error: 'Недопустимая реакция' });
  await q('INSERT INTO message_reactions (message_id,user_id,emoji) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [id, uid(req), emoji]);
  res.status(201).json({ ok: true });
}));
conv.delete('/messages/:id/reactions/:emoji', h(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await visibleMsg(id, uid(req)))) return res.status(404).json({ error: 'Сообщение не найдено' });
  await q('DELETE FROM message_reactions WHERE message_id=$1 AND user_id=$2 AND emoji=$3', [id, uid(req), decodeURIComponent(req.params.emoji)]);
  res.json({ ok: true });
}));
conv.post('/messages/:id/save', h(async (req, res) => {
  const id = Number(req.params.id);
  if (!(await visibleMsg(id, uid(req)))) return res.status(404).json({ error: 'Сообщение не найдено' });
  await q('INSERT INTO saved_messages (user_id,message_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [uid(req), id]);
  res.status(201).json({ ok: true });
}));
conv.delete('/messages/:id/save', h(async (req, res) => {
  await q('DELETE FROM saved_messages WHERE user_id=$1 AND message_id=$2', [uid(req), Number(req.params.id)]);
  res.json({ ok: true });
}));
conv.get('/saved', h(async (req, res) => {
  const { rows } = await q(`SELECT m.id,m.body,m.created_at,c.id AS conversation_id,c.type,c.title
    FROM saved_messages s JOIN conversation_messages m ON m.id=s.message_id
    JOIN conversations c ON c.id=m.conversation_id WHERE s.user_id=$1 AND m.deleted_at IS NULL ORDER BY s.created_at DESC LIMIT 100`, [uid(req)]);
  res.json({ messages: rows });
}));

export default conv;
