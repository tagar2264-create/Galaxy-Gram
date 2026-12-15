# Galaxy 2.7 — macOS-inspired modular dialogs

- Reworked the shared modal engine while preserving the existing `openDialog` call contract.
- Added macOS-style window chrome and spring-like open/close motion.
- Added mobile bottom-sheet behavior, safe-area padding and reduced-motion handling.
- Added keyboard accessibility: Escape, Tab focus trap, initial focus and focus restoration.
- Added field types and helper APIs for confirmation and prompt dialogs.
- Added async validation and danger-action styling.

Validation performed: `node --check` passed for `client/web/ui/modal.js` and `client/web/main.js`.
A full Vite build and interactive browser test were not run in this environment because dependencies are not installed here.
