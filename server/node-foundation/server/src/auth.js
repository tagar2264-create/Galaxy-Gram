import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32) {
  console.error('JWT_SECRET is missing or too short. Copy .env.example to .env and set a random secret of at least 32 characters.');
  process.exit(1);
}

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}
export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
export function createToken(user) {
  return jwt.sign({ sub: String(user.id), username: user.username }, secret, { expiresIn: '7d' });
}
export function readToken(token) {
  return jwt.verify(token, secret);
}
export function requireAuth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) return res.status(401).json({ error: 'Требуется вход в аккаунт' });
    req.auth = readToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
  }
}
