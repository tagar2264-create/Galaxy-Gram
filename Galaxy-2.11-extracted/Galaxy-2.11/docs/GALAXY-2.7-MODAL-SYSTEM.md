# Galaxy 2.7 — Modal System

## What's included
- macOS-inspired three-dot window chrome, translucent backdrop, spring entrance and exit motion.
- Mobile bottom-sheet presentation with safe-area spacing.
- Focus management, focus trapping, Escape handling, backdrop dismissal and return-focus behavior.
- Reduced-motion support through `prefers-reduced-motion`.
- Field types: text, password, email, URL, number, date, time, color, range, search, textarea, select, radio, checkbox and file.
- Optional asynchronous validation, required-field validation, danger action styling, compact and wide dialog sizes.
- Convenience helpers: `confirmDialog`, `promptDialog`, and `showNotice`.

## Existing API compatibility
Existing calls to `openDialog({ title, description, fields, submitLabel, cancelLabel, wide })` remain supported. The function still resolves with a values object on submit and `null` on dismissal.

## Example
```js
import { openDialog, confirmDialog, promptDialog } from './ui/modal.js';

const values = await openDialog({
  title: 'Создать папку',
  description: 'Укажи название новой папки.',
  fields: [{ name: 'name', label: 'Название', required: true }],
  submitLabel: 'Создать',
  validate: ({ name }) => name.trim().length < 2 ? 'Минимум 2 символа' : ''
});

const accepted = await confirmDialog({ title: 'Удалить чат?', danger: true });
const nickname = await promptDialog({ title: 'Переименовать', label: 'Новое имя' });
```
