const catalog = [1, 2, 3, 4, 5].map((id) => ({ id: String(id), src: `/assets/stickers/${id}.png` }));
export function stickerMarkup(id) {
  const sticker = catalog.find((item) => item.id === String(id));
  return sticker ? `<img class="chat-sticker" src="${sticker.src}" alt="Стикер" loading="lazy">` : null;
}
export function openStickerPicker(onSelect) {
  const layer = document.createElement('div');
  layer.className = 'galaxy-modal-layer';
  layer.innerHTML = `<section class="galaxy-modal sticker-modal" role="dialog" aria-modal="true" aria-labelledby="sticker-title"><header class="galaxy-modal-head"><div><h2 id="sticker-title">Стикеры Galaxy</h2><p>Выбери стикер для отправки</p></div><button class="modal-icon-btn" type="button" data-close aria-label="Закрыть">×</button></header><div class="sticker-grid">${catalog.map((item) => `<button type="button" class="sticker-choice" data-sticker="${item.id}" aria-label="Стикер ${item.id}"><img src="${item.src}" alt=""></button>`).join('')}</div></section>`;
  const close = () => { document.removeEventListener('keydown', onKey); layer.remove(); };
  const onKey = (event) => { if (event.key === 'Escape') close(); };
  layer.addEventListener('click', (event) => { if (event.target === layer || event.target.closest('[data-close]')) close(); });
  layer.querySelectorAll('[data-sticker]').forEach((button) => button.addEventListener('click', () => { onSelect(button.dataset.sticker); close(); }));
  document.addEventListener('keydown', onKey);
  document.body.append(layer);
}
