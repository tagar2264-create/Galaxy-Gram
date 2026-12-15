# Source integration map

| Source archive | What was used | What was not copied |
|---|---|---|
| Galaxy-full.zip (Galaxy 2.4) | Preserved as the base project; modified web client and added UI modules/assets | No existing server/API files intentionally replaced |
| rocketgram (1).zip | Five sticker PNGs and three avatar-frame PNGs | RocketGram server, account system, and payment/economy logic |
| Telegram-web-k-master.zip | Reviewed popup/component organization and interaction patterns | No source code or bundled assets copied; upstream license is GPL-3.0-only |
| GitGram bundled inside Galaxy 2.4 | Reviewed modal/navigation patterns | No wholesale replacement of Galaxy client or backend |

The archive contains a modular UI integration pass, not a complete merger of all application features.
