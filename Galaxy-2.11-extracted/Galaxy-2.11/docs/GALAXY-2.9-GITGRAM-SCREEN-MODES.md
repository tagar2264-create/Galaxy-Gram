# Galaxy 2.9 — GitGram screen controls

Adapted from the supplied GitGram source (`legacy/gitgram/public/app.js`, `applyScreen()` and `RATIOS`).

## Added to Galaxy
- Screen formats: Standard, 16:9, 4:3 and 5:4.
- Aspect-ratio scaling fills the viewport horizontally, following the source behavior; portrait mode inverts the ratio.
- Settings persist in `galaxy_preferences` / localStorage.
- Existing Galaxy settings for particles, compact chat list and sound preference are retained.
- Added configurable accent color.
- Layout is constrained to viewport height in stretched modes.

## Deliberate non-migration
GitGram's legacy server, JSON persistence, fixed phone allowlist and console OTP flow are not started or copied into Galaxy. Features such as Stories, WebRTC calls, voice messages, gifts/Stars, GitPlus, device alerts and GRAM balance remain migration targets; they are not claimed as implemented by this update. Each requires authenticated Galaxy API routes, persistence, authorization and tests.
