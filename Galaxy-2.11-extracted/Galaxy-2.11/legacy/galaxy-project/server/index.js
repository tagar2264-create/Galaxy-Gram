require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const crypto = require("crypto");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });
app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Starter storage: in-memory. Replace with PostgreSQL/SQLite before public deployment.
const users = new Map();
const messages = [];
const JWT_SECRET = process.env.JWT_SECRET || "dev-only-change-this-secret";
const publicUser = u => ({ id: u.id, username: u.username, createdAt: u.createdAt });
function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer /, "");
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch { res.status(401).json({ error: "Нужно войти в аккаунт" }); }
}
app.get("/api/health", (_, res) => res.json({ ok: true, app: "Galaxy" }));
app.post("/api/register", async (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");
  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) return res.status(400).json({ error: "Ник: 3–20 символов, латиница, цифры и _" });
  if (password.length < 8) return res.status(400).json({ error: "Пароль должен содержать минимум 8 символов" });
  const key = username.toLowerCase();
  if ([...users.values()].some(u => u.key === key)) return res.status(409).json({ error: "Такой ник уже занят" });
  const user = { id: crypto.randomUUID(), key, username, passwordHash: await bcrypt.hash(password, 12), createdAt: new Date().toISOString() };
  users.set(user.id, user);
  const token = jwt.sign({ id: user.id, username }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: publicUser(user) });
});
app.post("/api/login", async (req, res) => {
  const username = String(req.body.username || "").toLowerCase();
  const password = String(req.body.password || "");
  const user = [...users.values()].find(u => u.key === username);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return res.status(401).json({ error: "Неверный ник или пароль" });
  const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: "7d" });
  res.json({ token, user: publicUser(user) });
});
app.get("/api/me", auth, (req, res) => {
  const user = users.get(req.user.id);
  if (!user) return res.status(401).json({ error: "Аккаунт не найден" });
  res.json({ user: publicUser(user) });
});
app.get("/api/users", auth, (_, res) => res.json({ users: [...users.values()].map(publicUser) }));
app.get("/api/messages", auth, (req, res) => {
  const before = messages.slice(-100);
  res.json({ messages: before });
});
io.use((socket, next) => {
  try { socket.user = jwt.verify(socket.handshake.auth.token, JWT_SECRET); next(); }
  catch { next(new Error("unauthorized")); }
});
io.on("connection", socket => {
  socket.on("chat:send", payload => {
    const text = String(payload?.text || "").trim().slice(0, 4000);
    if (!text) return;
    const message = { id: crypto.randomUUID(), userId: socket.user.id, username: socket.user.username, text, createdAt: new Date().toISOString() };
    messages.push(message);
    if (messages.length > 500) messages.shift();
    io.emit("chat:message", message);
  });
});
const port = Number(process.env.PORT || 3001);
server.listen(port, () => console.log(`Galaxy API listening on http://localhost:${port}`));