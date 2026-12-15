# GitGram / RocketGram feature migration matrix

This ledger distinguishes features already in Galaxy from source preserved for later migration.

| Feature | Galaxy status |
|---|---|
| Direct, group and channel conversations | Existing Galaxy API/client baseline |
| Saved messages | Existing Galaxy API; client coverage is partial |
| Replies, edit/delete, reactions | Existing authenticated API endpoints; realtime/client parity is partial |
| Stickers and avatar frames from RocketGram | Assets integrated; picker/profile frame UI exists |
| GitGram screen ratios 16:9, 4:3, 5:4 | Integrated in Galaxy settings |
| Snow / hearts visual | Integrated, selectable and locally persisted |
| Custom accent, frame and font colors | Integrated through RGB color inputs and locally persisted |
| Monochrome outline interface icons | Integrated in Galaxy 2.11 |
| Stories (24h) | Not yet integrated end-to-end |
| Voice messages and media upload | Not yet integrated end-to-end |
| WebRTC voice calls | Not yet integrated end-to-end |
| Gifts, Stars, NFT shop and balances | Not yet integrated; requires a secure ledger and abuse controls |
| GitPlus / paid tags | Not yet integrated |
| Device/session management and new-login alerts | Not yet integrated end-to-end |
| Production push delivery | Registration scaffold exists; provider credentials and delivery configuration required |

## Source handling

- GitGram source is preserved under `legacy/gitgram/`.
- RocketGram source is preserved under `legacy/rocketgram/`.
- Neither legacy server is launched by Galaxy. Their authentication, persistence and realtime contracts differ from Galaxy's canonical authenticated API and PostgreSQL model.
- Assets copied into Galaxy are available to the active client; source code preserved in `legacy/` is reference material, not active runtime code.
