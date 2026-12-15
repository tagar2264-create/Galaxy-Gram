import { io } from "socket.io-client";
import "./style.css";

const API = "http://localhost:3001";
const app = document.querySelector("#app");
let token = localStorage.getItem("galaxy_token");
let currentUser = null;
let socket = null;
let activeTab = "chat";
let cachedMessages = [];

const initials = name => (name || "?").slice(0, 2).toUpperCase();
const time = date => new Date(date).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Ошибка сервера");
  return data;
}
function renderAuth() {
  app.innerHTML = `
    <main class="auth-wrap"><section class="auth-card">
      <div class="brand-mark">✦</div><div class="eyebrow">YOUR SPACE. YOUR PEOPLE.</div>
      <h1>Добро пожаловать<br><span>в Galaxy</span></h1>
      <p class="muted">Общайся. Создавай сообщества. Будь на связи.</p>
      <div class="auth-tabs"><button class="selected" data-mode="login">Войти</button><button data-mode="register">Создать аккаунт</button></div>
      <form id="auth-form"><label>Никнейм</label><input name="username" placeholder="Например, stargazer" autocomplete="username" required minlength="3">
      <label>Пароль</label><input name="password" type="password" placeholder="Минимум 8 символов" autocomplete="current-password" required minlength="8">
      <button class="primary wide" type="submit" id="auth-submit">Войти в Galaxy <span>→</span></button></form>
      <div class="error" id="auth-error"></div><div class="auth-foot">Galaxy Messenger <span>•</span> ранняя версия</div>
    </section></main>`;
  let mode = "login";
  app.querySelectorAll("[data-mode]").forEach(b => b.onclick = () => {
    mode = b.dataset.mode;
    app.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("selected", x === b));
    app.querySelector("#auth-submit").innerHTML = mode === "login" ? 'Войти в Galaxy <span>→</span>' : 'Создать аккаунт <span>→</span>';
    app.querySelector('[name="password"]').autocomplete = mode === "login" ? "current-password" : "new-password";
  });
  app.querySelector("#auth-form").onsubmit = async e => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const error = app.querySelector("#auth-error");
    const submit = app.querySelector("#auth-submit");
    submit.disabled = true; error.textContent = "";
    try {
      const data = await api(mode === "login" ? "/api/login" : "/api/register", { method: "POST", body: JSON.stringify({ username: form.get("username"), password: form.get("password") }) });
      token = data.token; currentUser = data.user; localStorage.setItem("galaxy_token", token); renderApp();
    } catch (err) { error.textContent = err.message; submit.disabled = false; }
  };
}
function renderApp() {
  app.innerHTML = `
  <div class="shell">
    <aside class="rail"><div class="rail-logo">✦</div><button class="rail-btn active" title="Сообщения">▤</button><button class="rail-btn" title="Сообщества" data-tab="communities">◈</button><button class="rail-btn" title="Друзья" data-tab="friends">♧</button><div class="rail-bottom"><div class="avatar small">${initials(currentUser.username)}</div></div></aside>
    <aside class="sidebar"><div class="side-head"><div><div class="eyebrow">GALAXY MESSENGER</div><h2>Сообщения</h2></div><button class="icon-btn" title="Новое сообщение">＋</button></div>
      <div class="search">⌕ <input placeholder="Поиск по Galaxy"></div>
      <div class="side-section">ЛИЧНОЕ</div><div class="conversation active"><div class="avatar violet">✦</div><div class="conv-copy"><b>Общий чат</b><span>Добро пожаловать в Galaxy!</span></div><span class="online-dot"></span></div>
      <div class="side-section spaced">СООБЩЕСТВА <button>＋</button></div><div class="empty-community">Твои сообщества появятся здесь</div>
      <div class="profile"><div class="avatar">${initials(currentUser.username)}</div><div class="profile-copy"><b>${escapeHtml(currentUser.username)}</b><span><i></i> В сети</span></div><button class="icon-btn" id="logout" title="Выйти">↪</button></div>
    </aside>
    <main class="chat-area"><header class="chat-head"><div class="avatar violet">✦</div><div><b>Общий чат</b><span><i></i> Galaxy • все пользователи</span></div><div class="head-actions"><button class="icon-btn" title="Поиск">⌕</button><button class="icon-btn" title="Информация">ⓘ</button></div></header>
      <section class="messages" id="messages"><div class="welcome"><div class="welcome-orb">✦</div><h2>Это начало чего-то <span>космического</span></h2><p>Напиши первое сообщение и поздоровайся со всеми.</p></div></section>
      <form class="composer" id="message-form"><button type="button" class="attach" title="Вложения (скоро)">＋</button><input id="message-input" maxlength="4000" placeholder="Написать сообщение..." autocomplete="off"><button class="send" type="submit" title="Отправить">↑</button></form>
      <div class="composer-hint">Enter — отправить <span>•</span> Будь добр к другим участникам</div>
    </main>
    <aside class="details"><div class="details-title">ИНФОРМАЦИЯ</div><div class="detail-art">✦</div><h3>Galaxy Community</h3><p>Место, где встречаются идеи и люди.</p><div class="detail-stat"><span>Участники</span><b id="member-count">—</b></div><div class="detail-stat"><span>Твой статус</span><b class="green">В сети</b></div><div class="detail-note">Космос ближе, чем кажется.</div></aside>
  </div>`;
  app.querySelector("#logout").onclick = () => { localStorage.removeItem("galaxy_token"); token = null; currentUser = null; if (socket) socket.disconnect(); renderAuth(); };
  app.querySelector("#message-form").onsubmit = e => { e.preventDefault(); const input = app.querySelector("#message-input"); const text = input.value.trim(); if (text && socket?.connected) { socket.emit("chat:send", { text }); input.value = ""; } };
  api("/api/users").then(d => { const count = app.querySelector("#member-count"); if (count) count.textContent = d.users.length; }).catch(() => {});
  api("/api/messages").then(d => { cachedMessages = d.messages; drawMessages(); }).catch(() => {});
  socket = io(API, { auth: { token } });
  socket.on("chat:message", msg => { cachedMessages.push(msg); if (cachedMessages.length > 100) cachedMessages.shift(); drawMessages(); });
  socket.on("connect_error", () => { const box = app.querySelector("#messages"); if (box) box.insertAdjacentHTML("beforeend", '<div class="system-error">Нет соединения с сервером. Проверь, запущен ли Galaxy API.</div>'); });
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c])); }
function drawMessages() {
  const box = app.querySelector("#messages"); if (!box) return;
  if (!cachedMessages.length) return;
  box.innerHTML = cachedMessages.map(m => `<article class="message ${m.userId === currentUser.id ? "mine" : ""}"><div class="avatar msg-avatar">${initials(m.username)}</div><div class="message-body"><div class="message-meta"><b>${escapeHtml(m.username)}</b><time>${time(m.createdAt)}</time></div><p>${escapeHtml(m.text).replace(/\n/g, "<br>")}</p></div></article>`).join("");
  box.scrollTop = box.scrollHeight;
}
async function boot() {
  if (!token) return renderAuth();
  try { const data = await api("/api/me"); currentUser = data.user; renderApp(); }
  catch { localStorage.removeItem("galaxy_token"); token = null; renderAuth(); }
}
boot();