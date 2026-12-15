const escape = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

let activeDialogs = [];
let dialogSequence = 0;

function fieldMarkup(field, index) {
  const id = `galaxy-field-${++dialogSequence}-${index}`;
  const name = escape(field.name || `field-${index}`);
  const label = field.label ? `<span class="galaxy-field-label">${escape(field.label)}${field.required ? ' <i>*</i>' : ''}</span>` : '';
  const required = field.required ? 'required' : '';
  const disabled = field.disabled ? 'disabled' : '';
  const placeholder = escape(field.placeholder || '');
  const value = escape(field.value ?? '');
  if (field.type === 'checkbox') return `<label class="galaxy-check" for="${id}"><input id="${id}" name="${name}" type="checkbox" ${field.checked ? 'checked' : ''} ${disabled}><span>${escape(field.label)}</span></label>`;
  if (field.type === 'radio') return `<fieldset class="galaxy-radio-field"><legend>${escape(field.label)}</legend>${(field.options || []).map((o, n) => `<label class="galaxy-radio-option"><input type="radio" name="${name}" value="${escape(o.value)}" ${String(o.value) === String(field.value) || (!field.value && n === 0) ? 'checked' : ''} ${required} ${disabled}><span>${escape(o.label)}</span></label>`).join('')}</fieldset>`;
  if (field.type === 'select') return `<label class="galaxy-field" for="${id}">${label}<select id="${id}" name="${name}" ${required} ${disabled}>${(field.options || []).map(o => `<option value="${escape(o.value)}" ${String(o.value) === String(field.value) ? 'selected' : ''}>${escape(o.label)}</option>`).join('')}</select></label>`;
  if (field.type === 'textarea') return `<label class="galaxy-field" for="${id}">${label}<textarea id="${id}" name="${name}" rows="${Math.min(10, Math.max(2, Number(field.rows) || 3))}" maxlength="${field.maxlength || 10000}" placeholder="${placeholder}" ${required} ${disabled}>${value}</textarea></label>`;
  if (field.type === 'file') return `<label class="galaxy-field" for="${id}">${label}<input id="${id}" name="${name}" type="file" accept="${escape(field.accept || '*/*')}" ${required} ${disabled}></label>`;
  const type = ['text','password','email','url','number','date','time','color','range','search'].includes(field.type) ? field.type : 'text';
  return `<label class="galaxy-field" for="${id}">${label}<input id="${id}" name="${name}" type="${type}" value="${value}" placeholder="${placeholder}" ${required} ${disabled} ${field.min !== undefined ? `min="${field.min}"` : ''} ${field.max !== undefined ? `max="${field.max}"` : ''} ${field.step !== undefined ? `step="${field.step}"` : ''} ${field.maxlength ? `maxlength="${field.maxlength}"` : ''} autocomplete="${escape(field.autocomplete || 'off')}"></label>`;
}

/** Accessible animated dialog. Resolves with field values or null when dismissed. */
export function openDialog({
  title, description = '', fields = [], submitLabel = 'Сохранить', cancelLabel = 'Отмена',
  wide = false, size = '', icon = '', eyebrow = '', danger = false, closeOnBackdrop = true,
  closeOnEscape = true, validate = null, onOpen = null
} = {}) {
  return new Promise((resolve) => {
    const previousFocus = document.activeElement;
    const layer = document.createElement('div');
    const dialogId = `galaxy-dialog-${++dialogSequence}`;
    layer.className = 'galaxy-modal-layer';
    layer.dataset.dialogId = dialogId;
    layer.innerHTML = `
      <section class="galaxy-modal ${wide ? 'is-wide' : ''} ${size ? `is-${escape(size)}` : ''}" role="dialog" aria-modal="true" aria-labelledby="${dialogId}-title" aria-describedby="${dialogId}-description" tabindex="-1">
        <div class="galaxy-window-topline" aria-hidden="true"><span></span><span></span><span></span><i></i></div>
        <header class="galaxy-modal-head">
          <div class="galaxy-modal-heading">${icon ? `<div class="galaxy-modal-symbol">${escape(icon)}</div>` : ''}<div>${eyebrow ? `<div class="galaxy-modal-eyebrow">${escape(eyebrow)}</div>` : ''}<h2 id="${dialogId}-title">${escape(title || 'Galaxy')}</h2>${description ? `<p id="${dialogId}-description">${escape(description)}</p>` : ''}</div></div>
          <button class="modal-icon-btn" type="button" data-close aria-label="Закрыть окно"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg></button>
        </header>
        <form class="galaxy-modal-form" novalidate><div class="galaxy-modal-fields">${fields.map(fieldMarkup).join('')}</div><div class="galaxy-modal-error" aria-live="polite" role="status"></div><footer class="galaxy-modal-actions"><button class="modal-secondary" type="button" data-close>${escape(cancelLabel)}</button><button class="modal-primary ${danger ? 'is-danger' : ''}" type="submit"><span>${escape(submitLabel)}</span><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h11m-4-4 4 4-4 4"/></svg></button></footer></form>
      </section>`;

    const modal = layer.querySelector('.galaxy-modal');
    const form = layer.querySelector('form');
    const errorBox = layer.querySelector('.galaxy-modal-error');
    let settled = false;
    let closingTimer;
    const cleanup = () => {
      clearTimeout(closingTimer);
      document.removeEventListener('keydown', onKey, true);
      activeDialogs = activeDialogs.filter(item => item !== layer);
      layer.remove();
      const top = activeDialogs.at(-1);
      if (top) top.querySelector('.galaxy-modal')?.focus();
      else if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
    const finish = (result) => {
      if (settled) return;
      settled = true;
      layer.classList.add('is-closing');
      modal.classList.add('is-closing');
      closingTimer = setTimeout(() => { cleanup(); resolve(result); }, 210);
    };
    const onKey = (event) => {
      if (!activeDialogs.length || activeDialogs.at(-1) !== layer) return;
      if (event.key === 'Escape' && closeOnEscape) { event.preventDefault(); finish(null); return; }
      if (event.key === 'Tab') {
        const focusable = [...modal.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])')].filter(el => el.offsetParent !== null);
        if (!focusable.length) { event.preventDefault(); modal.focus(); return; }
        const first = focusable[0], last = focusable.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    };

    layer.addEventListener('pointerdown', event => {
      if (event.target === layer && closeOnBackdrop) finish(null);
    });
    layer.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => finish(null)));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      errorBox.textContent = '';
      if (!form.reportValidity()) return;
      const values = Object.fromEntries(new FormData(form).entries());
      for (const field of fields) {
        if (field.type === 'checkbox') values[field.name] = Boolean(form.elements[field.name]?.checked);
        if (field.type === 'file') values[field.name] = form.elements[field.name]?.files?.[0] || null;
      }
      try {
        const validationMessage = validate ? await validate(values) : '';
        if (validationMessage) { errorBox.textContent = validationMessage; return; }
        finish(values);
      } catch (error) { errorBox.textContent = error?.message || 'Не удалось проверить данные'; }
    });

    document.body.append(layer);
    activeDialogs.push(layer);
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => {
      modal.classList.add('is-ready');
      const first = modal.querySelector('input:not([type="hidden"]),textarea,select,button:not([data-close])');
      (first || modal).focus({ preventScroll: true });
      try { onOpen?.(modal); } catch { /* Optional UI hook must not break the dialog. */ }
    });
  });
}

export async function confirmDialog({ title = 'Подтвердить действие', description = 'Это действие нельзя отменить.', confirmLabel = 'Подтвердить', cancelLabel = 'Отмена', danger = false } = {}) {
  const result = await openDialog({ title, description, submitLabel: confirmLabel, cancelLabel, danger, size: 'compact' });
  return result !== null;
}

export async function promptDialog({ title = 'Введите значение', description = '', label = 'Значение', value = '', placeholder = '', submitLabel = 'Готово', required = true } = {}) {
  const result = await openDialog({ title, description, fields: [{ name: 'value', label, value, placeholder, required }], submitLabel, size: 'compact' });
  return result ? result.value : null;
}

export function showNotice(message, title = 'Galaxy') {
  return openDialog({ title, description: message, fields: [], submitLabel: 'Понятно', cancelLabel: 'Закрыть', size: 'compact' }).then(() => undefined);
}
