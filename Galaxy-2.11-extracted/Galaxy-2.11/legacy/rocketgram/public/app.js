let token = localStorage.getItem('rg_token');
let deviceId = localStorage.getItem('rg_device_id') || Math.random().toString(36).substring(2, 15);
localStorage.setItem('rg_device_id', deviceId);

let me = null;
let socket = null;
let currentChat = null;
let allChats = [];
let bonusInterval = null;
let unreadMessages = {};
let chatActivity = {};
let headerReq = 0;
const STICKERS = [1, 2, 3, 4, 5];
const $ = (id) => document.getElementById(id);

function esc(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function avatarHtml(av) {
  av = av || '?';
  return String(av).startsWith('data:image') ? `<img src="${esc(av)}" alt="">` : esc(av);
}
function chatTitle(chat) { return chat.title || chat.name || 'Чат'; }
function currentChatObj() { return allChats.find(c => c.id === currentChat); }

async function api(path, options = {}) {
  options.headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
  if (token) options.headers.Authorization = 'Bearer ' + token;
  const res = await fetch(path, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token && path !== '/api/login') forceLogout();
    throw new Error(data.error || 'Ошибка');
  }
  return data;
}

function forceLogout() {
  localStorage.removeItem('rg_token');
  token = null;
  if (socket) socket.disconnect();
  location.reload();
}

// --- ВХОД / ВЫХОД ---
if (token) $('login').classList.add('hidden');

async function doLogin() {
  $('loginError').textContent = '';
  const phone = $('phone').value.trim();
  const code = $('code').value.trim();
  const cloudPassword = $('cloudPasswordInput').value.trim();
  try {
    const data = await api('/api/login', { method: 'POST', body: JSON.stringify({ phone, code, deviceId, cloudPassword }) });
    if (data.requirePassword) { $('loginError').textContent = 'Введите облачный пароль'; return; }
    startApp(data);
  } catch (err) { $('loginError').textContent = err.message; }
}
$('btnLogin').onclick = doLogin;
['phone', 'code', 'cloudPasswordInput'].forEach(id => $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') doLogin(); }));

$('logout').onclick = async () => {
  try { await api('/api/logout', { method: 'POST' }); } catch (e) {}
  forceLogout();
};

// --- БОНУС ---
function updateBonusButton() {
  const btn = $('btnClaimBonus');
  if (!btn || !me) return;
  clearInterval(bonusInterval);
  const cooldown = 24 * 60 * 60 * 1000;
  const last = me.lastBonusClaim || 0;
  const tick = () => {
    const r = cooldown - (Date.now() - last);
    if (r <= 0) {
      clearInterval(bonusInterval);
      btn.disabled = false; btn.textContent = '🎁 Ежедневный бонус';
      btn.style.background = 'var(--accent)'; btn.style.color = 'white';
      return false;
    }
    const h = Math.floor(r / 3600000), m = Math.floor((r % 3600000) / 60000), s = Math.floor((r % 60000) / 1000);
    btn.disabled = true; btn.textContent = `⏳ ${h}ч ${m}м ${s}с`;
    btn.style.background = 'var(--bg-input)'; btn.style.color = 'var(--text-muted)';
    return true;
  };
  if (tick()) bonusInterval = setInterval(tick, 1000);
}

// --- ПРОФИЛЬ ---
function renderProfile() {
  if (!me) return;
  $('profName').textContent = me.name; $('profUsername').textContent = me.username; $('profPhone').textContent = me.phone;
  $('profBio').textContent = me.bio || 'Нет описания'; $('profStars').textContent = me.stars; $('profGrams').textContent = me.grams;

  if (me.tag) { $('profTag').textContent = me.tag; $('profTag').classList.remove('hidden'); }
  else { $('profTag').classList.add('hidden'); }
  $('profPlus').classList.toggle('hidden', !me.rocketPlus);

  // Рамка профиля
  const profModal = $('profileModal').querySelector('.modal-content');
  profModal.className = 'modal-content tg-profile';
  if (me.profileFrame && me.profileFrame !== 'none') profModal.classList.add('apply-prof-' + me.profileFrame.replace('frame-prof-', 'frame-'));

  // Рамка аватара (картинка-оверлей на обёртке, чтобы не обрезалась overflow аватара)
  const profAvatar = $('profAvatar');
  profAvatar.className = 'tg-avatar';
  const profWrap = profAvatar.parentElement;
  profWrap.className = 'tg-avatar-wrap';
  if (me.avatarFrame && me.avatarFrame !== 'none') profWrap.classList.add('apply-av-' + me.avatarFrame.replace('frame-av-', 'frame-'));

  // RocketPlus
  if (me.rocketPlus) {
    $('btnBuyRocketPlus').classList.add('hidden');
    $('plusPromo').classList.add('hidden');
    $('profSecondaryUsername').innerHTML = '<span class="crown-icon"></span> ' + esc(me.secondaryUsername || '');
    $('profSecondaryUsername').classList.remove('hidden');
    $('premiumSettingsGroup').classList.remove('hidden');
    applyChatBackground(me.activeBg);
  } else {
    $('btnBuyRocketPlus').classList.remove('hidden');
    $('plusPromo').classList.remove('hidden');
    $('profSecondaryUsername').classList.add('hidden');
    $('premiumSettingsGroup').classList.add('hidden');
    applyChatBackground('default');
  }

  profAvatar.innerHTML = avatarHtml(me.avatar);

  const nftDisplay = $('activeNftDisplay');
  if (me.activeNft) {
    nftDisplay.textContent = me.activeNft.emoji; nftDisplay.style.background = me.activeNft.bg; nftDisplay.classList.remove('hidden');
    $('profHeaderBg').style.background = me.activeNft.bg;
  } else {
    nftDisplay.classList.add('hidden'); $('profHeaderBg').style.background = 'linear-gradient(135deg, #2aabee, #6c5ce7)';
  }
  $('btnRemoveCloud').classList.toggle('hidden', !me.hasCloudPassword);
  renderFrameGrids();
  updateBonusButton();
}

function applyChatBackground(bgName) {
  const panel = $('chatPanelBackground');
  panel.className = 'chat-panel';
  if (bgName && bgName !== 'default') panel.classList.add('bg-' + bgName);
}

// --- ПОКУПКИ ---
async function buyPlus() {
  if (!confirm('Купить RocketPlus за 100 ⭐?')) return;
  try {
    const data = await api('/api/user/buy-plus', { method: 'POST' });
    me = data.user; renderProfile(); alert('RocketPlus успешно куплен! Вам выдан 2-й юзернейм.');
  } catch (e) { alert(e.message); }
}
$('btnBuyRocketPlus').onclick = buyPlus;
$('btnBuyRocketPlus2').onclick = buyPlus;

$('btnBuyTag').onclick = async () => {
  if (!confirm('Купить случайный светящийся тег за 50 ⭐?')) return;
  try {
    const data = await api('/api/user/buy-item', { method: 'POST', body: JSON.stringify({ itemType: 'tag' }) });
    me = data.user; renderProfile(); alert(`Вы купили тег: ${me.tag}`);
  } catch (e) { alert(e.message); }
};

// --- РАМКИ ---
const FRAME_PRICE = 50;
const FRAME_CATALOG = {
  avatar: [{ id: 'frame-av-1', name: 'Цветок' }, { id: 'frame-av-2', name: 'Облако' }, { id: 'frame-av-3', name: 'Небо' }],
  profile: [{ id: 'frame-prof-1', name: 'Скелет' }, { id: 'frame-prof-2', name: 'Глаза' }]
};

// Заполняет все сетки выбора рамок (в настройках и в окне «Рамки»)
function renderFrameGrids() {
  if (!me) return;
  document.querySelectorAll('[data-frames]').forEach(grid => {
    const type = grid.dataset.frames;
    const activeId = (type === 'avatar' ? me.avatarFrame : me.profileFrame) || 'none';
    grid.innerHTML = '';
    const items = [{ id: 'none', name: 'Нет' }, ...FRAME_CATALOG[type]];
    items.forEach(f => {
      const owned = f.id === 'none' || (me.ownedFrames || []).includes(f.id);
      const el = document.createElement('div');
      el.className = 'frame-item' + (f.id === 'none' ? ' none' : '') + (owned ? ' owned' : '') + (activeId === f.id ? ' active' : '');
      const preview = f.id === 'none' ? '<div class="frame-preview">∅</div>' : `<div class="frame-preview ${f.id}"></div>`;
      const price = f.id === 'none' ? '' : `<span class="frame-price">${owned ? 'куплена' : FRAME_PRICE + ' ⭐'}</span>`;
      el.innerHTML = `${preview}<span>${f.name}</span>${price}`;
      el.onclick = () => chooseFrame(type, f.id);
      grid.appendChild(el);
    });
  });
}

async function chooseFrame(type, frameId) {
  try {
    if (frameId === 'none') {
      me = (await api('/api/user/select-frame', { method: 'POST', body: JSON.stringify({ type, frameId: 'none' }) })).user;
    } else {
      const owned = (me.ownedFrames || []).includes(frameId);
      if (!owned && !confirm(`Купить эту рамку за ${FRAME_PRICE} ⭐?`)) return;
      me = (await api('/api/user/buy-frame', { method: 'POST', body: JSON.stringify({ type, frameId }) })).user;
    }
    renderProfile();
  } catch (e) { alert(e.message); }
}

$('btnResetFrames').onclick = async () => {
  try {
    await api('/api/user/select-frame', { method: 'POST', body: JSON.stringify({ type: 'avatar', frameId: 'none' }) });
    me = (await api('/api/user/select-frame', { method: 'POST', body: JSON.stringify({ type: 'profile', frameId: 'none' }) })).user;
    renderProfile();
  } catch (e) { alert(e.message); }
};
$('btnOpenFrames').onclick = () => { renderFrameGrids(); $('framesModal').classList.remove('hidden'); };

// --- ШАПКА ЧАТА ---
async function updateChatHeader(chat) {
  const req = ++headerReq;
  $('chatHeadInfo').onclick = null;

  if (chat.type !== 'private') {
    $('headTitle').textContent = chat.name;
    $('headAvatar').textContent = chat.type === 'channel' ? '📢' : '💬';
    $('headStatus').textContent = chat.type === 'channel' ? 'канал' : 'группа';
    return;
  }

  // сразу показываем то, что уже знаем
  $('headTitle').textContent = chatTitle(chat);
  $('headAvatar').innerHTML = chat.peerAvatar ? avatarHtml(chat.peerAvatar) : '👤';
  $('headStatus').textContent = 'нажмите для профиля';

  const targetId = chat.peerId || (chat.members || []).find(id => id !== me.id);
  if (!targetId) return;
  try {
    const peer = (await api('/api/users/' + targetId)).user;
    if (req !== headerReq) return; // пользователь уже переключился на другой чат
    $('headTitle').textContent = peer.name;
    $('headStatus').textContent = peer.secondaryUsername || peer.username;
    $('headAvatar').innerHTML = avatarHtml(peer.avatar);

    $('chatHeadInfo').onclick = () => {
      $('peerName').textContent = peer.name;
      $('peerTag').textContent = peer.tag || ''; $('peerTag').className = peer.tag ? 'tag-badge' : 'hidden';
      $('peerPlus').classList.toggle('hidden', !peer.rocketPlus);
      $('peerUsername').innerHTML = peer.secondaryUsername
        ? `<span style="color:var(--text-muted); text-decoration:line-through; font-size:13px;">${esc(peer.username)}</span><br><span class="premium-username"><span class="crown-icon"></span> ${esc(peer.secondaryUsername)}</span>`
        : esc(peer.username);
      $('peerBio').textContent = peer.bio || 'Нет описания';

      const peerAvatar = $('peerAvatar');
      peerAvatar.className = 'tg-avatar';
      const peerWrap = peerAvatar.parentElement;
      peerWrap.className = 'tg-avatar-wrap';
      if (peer.avatarFrame && peer.avatarFrame !== 'none') peerWrap.classList.add('apply-av-' + peer.avatarFrame.replace('frame-av-', 'frame-'));

      const peerModalContent = $('peerProfileModal').querySelector('.modal-content');
      peerModalContent.className = 'modal-content tg-profile';
      if (peer.profileFrame && peer.profileFrame !== 'none') peerModalContent.classList.add('apply-prof-' + peer.profileFrame.replace('frame-prof-', 'frame-'));

      peerAvatar.innerHTML = avatarHtml(peer.avatar);
      const nft = $('peerActiveNft');
      if (peer.activeNft) { nft.textContent = peer.activeNft.emoji; nft.style.background = peer.activeNft.bg; nft.classList.remove('hidden'); $('peerHeaderBg').style.background = peer.activeNft.bg; }
      else { nft.classList.add('hidden'); $('peerHeaderBg').style.background = 'linear-gradient(135deg, #2aabee, #6c5ce7)'; }

      $('peerProfileModal').classList.remove('hidden');
    };
  } catch (e) { /* оставляем то, что показали сразу */ }
}

// --- ЗАПУСК ---
async function startApp(data) {
  token = data.token; me = data.user; localStorage.setItem('rg_token', token);
  try {
    allChats = (await api('/api/chats')).chats;
  } catch (e) {
    $('login').classList.remove('hidden'); $('loginError').textContent = e.message; return;
  }
  currentChat = null; unreadMessages = {}; chatActivity = {};
  renderProfile(); renderChats();
  $('emptyChatState').classList.remove('hidden'); $('activeChatContainer').classList.add('hidden');
  document.querySelectorAll('.modal').forEach(m => m.classList.add('hidden'));
  $('login').classList.add('hidden'); $('app').classList.remove('hidden');
  connectSocket();
}

// --- РЕНДЕР ЧАТОВ ---
function renderChats() {
  const container = $('chatsList'); container.innerHTML = '';
  const sorted = [...allChats].sort((a, b) => (chatActivity[b.id] || 0) - (chatActivity[a.id] || 0));
  sorted.forEach((chat) => {
    const el = document.createElement('div');
    el.className = 'chat ' + (currentChat === chat.id ? 'active' : '');
    const unread = unreadMessages[chat.id];
    const unreadCount = unread ? `<div class="unread-badge">${unread}</div>` : '';
    let avatar;
    if (chat.type === 'private') avatar = chat.peerAvatar ? avatarHtml(chat.peerAvatar) : '👤';
    else avatar = chat.type === 'channel' ? '📢' : '💬';
    const bg = chat.type === 'channel' ? '#f5af19' : (chat.type === 'private' ? 'var(--accent)' : '#5c75d6');
    el.innerHTML = `
      <div class="avatar" style="background: ${bg}">${avatar}</div>
      <div class="chat-info">
        <div class="chat-top"><div class="chat-title">${esc(chatTitle(chat))}</div></div>
        <div class="chat-bottom"><div class="chat-preview">${esc(chat.username || (chat.type === 'private' ? 'Личный чат' : ''))}</div>${unreadCount}</div>
      </div>
    `;
    el.onclick = () => switchChat(chat.id);
    container.appendChild(el);
  });
}

function switchChat(id) {
  const chat = allChats.find(c => c.id === id);
  if (!chat) return;
  currentChat = id;
  delete unreadMessages[id];

  $('emptyChatState').classList.add('hidden'); $('activeChatContainer').classList.remove('hidden');
  $('messages').innerHTML = '';
  $('stickerPanel').classList.add('hidden');
  updateChatHeader(chat);

  const isAdmin = chat.creatorId === me.id || (chat.admins && chat.admins.includes(me.id));
  $('chatSettingsBtn').classList.toggle('hidden', !(isAdmin && chat.type !== 'private'));

  if (chat.type === 'channel' && !isAdmin) { $('messageForm').classList.add('hidden'); $('readOnlyBanner').classList.remove('hidden'); }
  else { $('messageForm').classList.remove('hidden'); $('readOnlyBanner').classList.add('hidden'); }

  if (socket) socket.emit('join:chat', id);
  if (window.innerWidth <= 768) $('app').classList.add('mobile-chat-open');
  renderChats();
}

$('chatSettingsBtn').onclick = async (e) => {
  e.stopPropagation();
  const chat = currentChatObj(); if (!chat) return;
  const name = prompt('Новое название:', chat.name);
  if (!name || !name.trim()) return;
  try {
    const d = await api(`/api/chats/${chat.id}/rename`, { method: 'POST', body: JSON.stringify({ name }) });
    applyChatUpdate(d.chat);
  } catch (err) { alert(err.message); }
};

function applyChatUpdate(chat) {
  const i = allChats.findIndex(c => c.id === chat.id);
  if (i >= 0) allChats[i] = { ...allChats[i], ...chat }; else allChats.push(chat);
  renderChats();
  if (chat.id === currentChat) updateChatHeader(allChats.find(c => c.id === chat.id));
}

// --- WEBSOCKET ---
function connectSocket() {
  if (socket) socket.disconnect();
  socket = io({ auth: { token } });

  socket.on('connect', () => { if (currentChat) socket.emit('join:chat', currentChat); });
  socket.on('connect_error', (err) => { if (err && err.message === 'unauthorized') forceLogout(); });

  socket.on('history', ({ chatId, messages }) => {
    if (chatId !== currentChat) return; // пришла история чата, который уже закрыли
    $('messages').innerHTML = '';
    messages.forEach(addMessage);
    $('messages').scrollTop = $('messages').scrollHeight;
  });

  socket.on('message:new', (msg) => {
    chatActivity[msg.chatId] = msg.ts;
    if (msg.chatId !== currentChat) return;
    const box = $('messages');
    const nearBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 150;
    addMessage(msg);
    if (nearBottom || msg.user.id === me.id) box.scrollTop = box.scrollHeight;
    renderChats();
  });

  // сообщение в чате, который сейчас не открыт
  socket.on('message:notify', (msg) => {
    chatActivity[msg.chatId] = msg.ts;
    if (msg.user.id !== me.id) unreadMessages[msg.chatId] = (unreadMessages[msg.chatId] || 0) + 1;
    renderChats();
  });

  socket.on('chat:created', (chat) => { if (!allChats.find(c => c.id === chat.id)) { allChats.push(chat); renderChats(); } });
  socket.on('chat:updated', applyChatUpdate);
  socket.on('error:paid', (msg) => alert(msg));
  socket.on('error:msg', (msg) => alert(msg));
  socket.on('update:me', (updatedUser) => { me = updatedUser; renderProfile(); });
}

function addMessage(msg) {
  const chat = currentChatObj();
  const mine = msg.user.id === me.id;
  const wrap = document.createElement('div');
  wrap.className = 'msg ' + (mine ? 'mine' : 'other');
  const content = msg.isSticker
    ? `<img src="${esc(msg.text)}" class="sticker-msg-img" alt="sticker">`
    : `<div class="msg-text">${esc(msg.text)}</div>`;
  const sender = (!mine && chat && chat.type !== 'private') ? `<div class="msg-sender">${esc(msg.user.name)}</div>` : '';
  const time = new Date(msg.ts).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  wrap.innerHTML = `<div class="bubble" style="${msg.isSticker ? 'background:transparent; padding:0;' : ''}">${sender}${content}<div class="msg-time">${time}</div></div>`;
  $('messages').appendChild(wrap);
}

// --- ОТПРАВКА ---
$('messageForm').onsubmit = (e) => {
  e.preventDefault();
  const txt = $('messageInput').value.trim();
  if (txt && socket && currentChat) { socket.emit('message:send', { text: txt, chatId: currentChat }); $('messageInput').value = ''; }
};

function buildStickerPanel() {
  const panel = $('stickerPanel'); panel.innerHTML = '';
  STICKERS.forEach(n => {
    const img = document.createElement('img');
    img.src = `/stickers/${n}.png`; img.className = 'sticker-img'; img.alt = 'sticker';
    img.onclick = () => {
      if (socket && currentChat) socket.emit('message:send', { text: `/stickers/${n}.png`, chatId: currentChat, isSticker: true });
      panel.classList.add('hidden');
    };
    panel.appendChild(img);
  });
}
buildStickerPanel();
$('toggleStickers').onclick = () => $('stickerPanel').classList.toggle('hidden');

// --- МОДАЛКИ ---
function closeModal(m) { if (!m) return; m.classList.add('hidden'); switchMobileTab('Chats'); }
document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', (e) => { if (e.target === m) closeModal(m); }));
document.querySelectorAll('.close-modal').forEach(btn => { btn.onclick = (e) => { e.stopPropagation(); closeModal(btn.closest('.modal')); }; });
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = [...document.querySelectorAll('.modal:not(.hidden)')].pop();
  if (open) closeModal(open);
});

$('btnClaimBonus').onclick = async () => {
  try { me = (await api('/api/claim-bonus', { method: 'POST' })).user; renderProfile(); alert('Бонус получен!'); }
  catch (e) { alert(e.message); }
};

// --- НАСТРОЙКИ ---
$('openSettingsFromProfile').onclick = () => {
  $('profileModal').classList.add('hidden');
  $('setName').value = me.name; $('setUsername').value = me.username; $('setBio').value = me.bio || '';
  $('setCloudPassword').value = ''; $('setAvatarFile').value = '';
  if (me.rocketPlus) {
    $('setPaidPrice').value = me.paidMessagesPrice || 0;
    $('setBg').value = me.activeBg || 'default';
    $('setSecondaryUsername').value = me.secondaryUsername || '';
  }
  $('setSnow').value = isSnowEnabled ? 'on' : 'off';
  $('btnRemoveCloud').classList.toggle('hidden', !me.hasCloudPassword);
  $('settingsModal').classList.remove('hidden');
};

$('saveSettingsBtn').onclick = async () => {
  const body = { name: $('setName').value, username: $('setUsername').value, bio: $('setBio').value };
  if ($('setCloudPassword').value) body.cloudPassword = $('setCloudPassword').value;
  if (me.rocketPlus) {
    body.paidMessagesPrice = Number($('setPaidPrice').value) || 0;
    body.activeBg = $('setBg').value;
    body.secondaryUsername = $('setSecondaryUsername').value;
  }
  try {
    me = (await api('/api/user/update', { method: 'POST', body: JSON.stringify(body) })).user;
    renderProfile(); $('settingsModal').classList.add('hidden'); switchMobileTab('Chats');
  } catch (e) { alert(e.message); }
};

$('btnRemoveCloud').onclick = async () => {
  if (!confirm('Отключить облачный пароль?')) return;
  try {
    me = (await api('/api/user/update', { method: 'POST', body: JSON.stringify({ cloudPassword: '' }) })).user;
    renderProfile(); alert('Облачный пароль отключён');
  } catch (e) { alert(e.message); }
};

// Аватар сжимается до 256×256, иначе data.json и каждый ответ сервера раздуваются
function resizeImage(file, size = 256) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file); const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement('canvas'); c.width = c.height = size;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url); resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Не удалось прочитать картинку')); };
    img.src = url;
  });
}
$('setAvatarFile').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const avatar = await resizeImage(file);
    me = (await api('/api/user/update', { method: 'POST', body: JSON.stringify({ avatar }) })).user;
    renderProfile();
  } catch (err) { alert(err.message); }
};

$('headerMenuBtn').onclick = () => { renderProfile(); $('profileModal').classList.remove('hidden'); };
$('openCreateChat').onclick = () => $('createChatModal').classList.remove('hidden');
$('createChatBtn').onclick = async () => {
  try {
    const data = await api('/api/chats/create', { method: 'POST', body: JSON.stringify({ name: $('newChatName').value, type: $('newChatType').value, username: $('newChatUsername').value }) });
    if (!allChats.find(c => c.id === data.chat.id)) allChats.push(data.chat);
    $('newChatName').value = ''; $('newChatUsername').value = '';
    $('createChatModal').classList.add('hidden');
    switchChat(data.chat.id);
  } catch (e) { alert(e.message); }
};

// --- NFT ---
$('btnOpenStore').onclick = async () => {
  const grid = $('storeGrid'); grid.innerHTML = '';
  try {
    const { items } = await api('/api/nft/store');
    items.forEach(n => {
      const el = document.createElement('div'); el.className = 'nft-item'; el.style.background = n.bg;
      el.innerHTML = `<div class="nft-emoji">${esc(n.emoji)}</div><div class="nft-name">${esc(n.name)}</div><div class="nft-rarity">${esc(n.rarity)}</div><div class="nft-price">${n.price} ⭐</div>`;
      el.onclick = async () => {
        if (!confirm(`Купить ${n.name} за ${n.price} ⭐?`)) return;
        try { me = (await api('/api/nft/buy', { method: 'POST', body: JSON.stringify({ nftId: n.id }) })).user; renderProfile(); alert('Куплено!'); }
        catch (e) { alert(e.message); }
      };
      grid.appendChild(el);
    });
  } catch (e) { grid.innerHTML = `<p style="color:var(--text-muted); grid-column:1/-1; text-align:center;">${esc(e.message)}</p>`; }
  $('storeModal').classList.remove('hidden');
};

$('btnMyNfts').onclick = () => {
  const grid = $('myNftsGrid'); grid.innerHTML = '';
  if (!me.nfts || me.nfts.length === 0) {
    grid.innerHTML = '<p style="color:var(--text-muted); grid-column: 1 / -1; text-align: center;">Нет NFT</p>';
  } else {
    if (me.activeNft) {
      const off = document.createElement('button'); off.type = 'button'; off.className = 'link-btn'; off.style.gridColumn = '1 / -1';
      off.textContent = 'Снять текущий NFT';
      off.onclick = async () => {
        try { me = (await api('/api/nft/select', { method: 'POST', body: JSON.stringify({ uniqueId: null }) })).user; renderProfile(); $('myNftsModal').classList.add('hidden'); }
        catch (e) { alert(e.message); }
      };
      grid.appendChild(off);
    }
    [...me.nfts].reverse().forEach(n => {
      const el = document.createElement('div'); el.className = 'nft-item'; el.style.background = n.bg;
      if (me.activeNft && me.activeNft.uniqueId === n.uniqueId) el.style.outline = '2px solid var(--accent)';
      el.innerHTML = `<div class="nft-emoji">${esc(n.emoji)}</div><div class="nft-name">${esc(n.name)}</div><div class="nft-rarity">${esc(n.rarity)}</div>`;
      el.onclick = async () => {
        try { me = (await api('/api/nft/select', { method: 'POST', body: JSON.stringify({ uniqueId: n.uniqueId }) })).user; renderProfile(); $('myNftsModal').classList.add('hidden'); }
        catch (e) { alert(e.message); }
      };
      grid.appendChild(el);
    });
  }
  $('myNftsModal').classList.remove('hidden');
};

// --- ПОИСК ---
let searchSeq = 0, searchTimer = null;
$('searchInput').oninput = (e) => {
  clearTimeout(searchTimer);
  const q = e.target.value.trim();
  if (!q) { searchSeq++; $('searchResults').classList.add('hidden'); return; }
  searchTimer = setTimeout(() => doSearch(q), 250);
};
document.addEventListener('click', (e) => { if (!e.target.closest('.search-container')) $('searchResults').classList.add('hidden'); });

async function doSearch(q) {
  const seq = ++searchSeq;
  let data;
  try { data = await api('/api/search?q=' + encodeURIComponent(q)); } catch (e) { return; }
  if (seq !== searchSeq) return; // устаревший ответ
  const c = $('searchResults'); c.innerHTML = '';
  if (data.users.length === 0 && data.chats.length === 0) c.innerHTML = '<div class="search-item" style="color:var(--text-muted)">Ничего не найдено</div>';

  data.users.forEach(u => {
    const el = document.createElement('div'); el.className = 'search-item';
    const tagHtml = u.tag ? `<span class="tag-badge" style="font-size:10px;">${esc(u.tag)}</span>` : '';
    const plus = u.rocketPlus ? ' 🚀' : '';
    const nameHtml = u.secondaryUsername
      ? `<b>${esc(u.name)}</b>${plus} ${tagHtml}<br><small style="color:var(--text-muted)">${esc(u.username)}</small><br><small class="premium-username"><span class="crown-icon"></span> ${esc(u.secondaryUsername)}</small>`
      : `<b>${esc(u.name)}</b>${plus} ${tagHtml}<br><small style="color:var(--text-muted)">${esc(u.username)}</small>`;
    el.innerHTML = `<div class="avatar" style="width:36px;height:36px;font-size:15px;">${avatarHtml(u.avatar)}</div><div>${nameHtml}</div>`;
    el.onclick = async () => {
      try {
        const dm = await api('/api/chats/dm', { method: 'POST', body: JSON.stringify({ targetId: u.id }) });
        const i = allChats.findIndex(ac => ac.id === dm.chat.id);
        if (i >= 0) allChats[i] = dm.chat; else allChats.push(dm.chat);
        $('searchInput').value = ''; c.classList.add('hidden');
        switchChat(dm.chat.id);
      } catch (err) { alert(err.message); }
    };
    c.appendChild(el);
  });

  data.chats.forEach(ch => {
    const el = document.createElement('div'); el.className = 'search-item';
    el.innerHTML = `<div class="avatar" style="width:36px;height:36px;font-size:16px;background:${ch.type === 'channel' ? '#f5af19' : '#5c75d6'}">${ch.type === 'channel' ? '📢' : '💬'}</div><div><b>${esc(ch.name)}</b><br><small style="color:var(--text-muted)">${esc(ch.username || (ch.type === 'channel' ? 'канал' : 'группа'))}</small></div>`;
    el.onclick = () => {
      if (!allChats.find(ac => ac.id === ch.id)) allChats.push(ch);
      $('searchInput').value = ''; c.classList.add('hidden');
      switchChat(ch.id);
    };
    c.appendChild(el);
  });
  c.classList.remove('hidden');
}

// --- МОБИЛЬНАЯ НАВИГАЦИЯ ---
function switchMobileTab(tabName) {
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  if ($('nav' + tabName)) $('nav' + tabName).classList.add('active');
}
$('navChats').onclick = () => { switchMobileTab('Chats'); $('app').classList.remove('mobile-chat-open'); };
$('navSettings').onclick = () => { $('openSettingsFromProfile').click(); switchMobileTab('Settings'); };
$('navProfile').onclick = () => { renderProfile(); $('profileModal').classList.remove('hidden'); switchMobileTab('Profile'); };
$('mobileBackBtn').onclick = (e) => { e.stopPropagation(); $('app').classList.remove('mobile-chat-open'); switchMobileTab('Chats'); };

// --- СНЕГ ---
let isSnowEnabled = localStorage.getItem('rg_snow') === 'on';
function applySnow() {
  const container = $('snow-container'); if (!container) return;
  if (!isSnowEnabled) { container.innerHTML = ''; return; }
  if (container.children.length > 0) return;
  const flakeChars = ['❅', '❆', '❄', '✧'];
  for (let i = 0; i < 40; i++) {
    const flake = document.createElement('div'); flake.className = 'snowflake';
    flake.textContent = flakeChars[Math.floor(Math.random() * flakeChars.length)];
    flake.style.left = Math.random() * 100 + 'vw';
    flake.style.animationDuration = Math.random() * 6 + 4 + 's';
    flake.style.animationDelay = Math.random() * 5 + 's';
    flake.style.fontSize = Math.random() * 10 + 10 + 'px';
    container.appendChild(flake);
  }
}
const snowSelect = $('setSnow');
if (snowSelect) {
  snowSelect.value = isSnowEnabled ? 'on' : 'off';
  snowSelect.onchange = (e) => { isSnowEnabled = e.target.value === 'on'; localStorage.setItem('rg_snow', isSnowEnabled ? 'on' : 'off'); applySnow(); };
}
applySnow();

// --- СТАРТ ---
if (token) {
  api('/api/me').then(data => startApp({ token, user: data.user }))
    .catch(() => { $('login').classList.remove('hidden'); });
} else {
  $('login').classList.remove('hidden');
}
