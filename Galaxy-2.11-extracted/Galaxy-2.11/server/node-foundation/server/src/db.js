import 'dotenv/config';
import pg from 'pg';

if (!process.env.DATABASE_URL) { console.error('DATABASE_URL не задан (строка подключения PostgreSQL)'); process.exit(1); }
const url = process.env.DATABASE_URL;
const useSsl = process.env.PGSSL === '1' || /sslmode=require|neon\.tech/.test(url);
export const pool = new pg.Pool({
  connectionString: url,
  ssl: useSsl ? { rejectUnauthorized: false } : false,
  max: 8,
  idleTimeoutMillis: 30000,
  keepAlive: true
});
// Облачные базы закрывают простаивающие соединения: не даём этому уронить сервер
pool.on('error', e => console.error('PG idle client error:', e.message));
export const q = (text, params = []) => pool.query(text, params);
export const one = async (text, params) => (await q(text, params)).rows[0];
export const isMember = async (cid, userId) => !!(await one('SELECT 1 FROM conversation_members WHERE conversation_id=$1 AND user_id=$2', [cid, userId]));
export const getUser = id => one('SELECT id, username, display_name, avatar_color, bio, avatar_data, avatar_frame FROM users WHERE id=$1', [id]);
export const pub = u => ({ id: u.id, username: u.username, displayName: u.display_name, avatarColor: u.avatar_color, bio: u.bio || '', avatarData: u.avatar_data || null, avatarFrame: u.avatar_frame || 'none' });
export const userOf = m => ({ id: m.user_id, username: m.username, displayName: m.display_name, avatarColor: m.avatar_color, avatarData: m.avatar_data || null, avatarFrame: m.avatar_frame || 'none' });
export const h = fn => (req, res, next) => fn(req, res).catch(next);
export const uid = req => Number(req.auth.sub);

await q(`
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY, username TEXT NOT NULL, password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL, avatar_color TEXT NOT NULL DEFAULT '#8b5cf6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username));
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS conversations (
  id SERIAL PRIMARY KEY, type TEXT NOT NULL CHECK (type IN ('direct','group','channel')),
  title TEXT, owner_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS conversation_members (
  conversation_id INT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, user_id));
CREATE INDEX IF NOT EXISTS cm_user_idx ON conversation_members(user_id);
CREATE TABLE IF NOT EXISTS conversation_messages (
  id SERIAL PRIMARY KEY, conversation_id INT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 4000),
  reply_to_id INT REFERENCES conversation_messages(id) ON DELETE SET NULL,
  edited_at TIMESTAMPTZ, deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS cmsg_page_idx ON conversation_messages(conversation_id, id DESC);
CREATE TABLE IF NOT EXISTS message_reactions (
  message_id INT NOT NULL REFERENCES conversation_messages(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  emoji TEXT NOT NULL CHECK (char_length(emoji) BETWEEN 1 AND 32),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (message_id, user_id, emoji));
CREATE TABLE IF NOT EXISTS push_devices (
  id SERIAL PRIMARY KEY, user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('android','ios','web')), token TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS push_devices_user_idx ON push_devices(user_id);
CREATE TABLE IF NOT EXISTS saved_messages (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_id INT NOT NULL REFERENCES conversation_messages(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, message_id));
`);

// Profile extensions; safe to run on existing PostgreSQL databases.
await q(`ALTER TABLE users ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_data TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_frame TEXT NOT NULL DEFAULT 'none';`);
