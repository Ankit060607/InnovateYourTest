# Version 8: what changed

1. **Login by email only** for everyone. Email is mandatory at sign-up and at student admission.
2. **Tests always get made.** AI first, then saved questions, then the built-in generator (server/src/services/offline.js). No error screen.
3. **Sample papers always get made.** AI (two tries), then the built-in paper maker.
4. **AI engines** (three of them, set in server/.env) are tried in order. An engine with a wrong key or no credit is paused for 10 minutes so nothing slows down. Gemini tries several models, because the free limit is per model.
5. **No AI brand names anywhere on the website.** The site says "Standard AI" (free) and "Premium AI" (paid). The names stay only inside server/.env and the developer guides.
6. **Chat**: messages cannot be missed any more (polling with overlap), a pop-up appears for new messages, and a "reconnecting" notice shows when the internet drops.
7. **Meetings** open in their own browser tab (free video pages limit embedded windows to 5 minutes). The link can be copied.
8. **Logins tab** at the top of the home, pricing, about and papers pages, listing every login.
9. Clear MongoDB error message at start (wrong password, IP not allowed).

Run `npm run check` in the server folder to test every key. Copy `server/.env.example` to `server/.env` and fill it in.
