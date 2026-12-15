# Galaxy 2.9 — GitGram screen controls

## Added
- GitGram-inspired display formats: Standard, 16:9, 4:3 and 5:4.
- Horizontal viewport scaling for selected aspect ratios; portrait orientation inverts the ratio.
- Screen format is available in Galaxy Settings and persists locally.
- Accent color selection persists locally.
- Existing effects, compact chat list and sound preference controls remain available.

## Source-based feature inventory
The supplied GitGram README lists direct/group/channel chats, saved messages, replies, edits/deletes, reactions, stickers, media, voice messages, WebRTC calls, 24-hour stories, gifts/Stars, GitPlus, profile frames, tags, GRAM balance, snow, color palette, screen ratios, mobile layout, device list and new-device alerts.

This release ports the screen-ratio controls and accent customization only. Other features remain migration targets and must be implemented against Galaxy's authenticated API and data model. The legacy GitGram server and its JSON persistence are not enabled.

## Validation
- `node --check` passed for the modified Galaxy web client JavaScript.
- Full Vite production build and live browser/device tests were not run in this environment.
