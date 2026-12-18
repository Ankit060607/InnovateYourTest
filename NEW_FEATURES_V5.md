# V5 changes

**Previous year papers and Books (two buttons on the home screen)**
- Buttons are on the public front page, the student dashboard and the self-learner home. They open `/library`.
- The student chooses: Class (1 to 12), Board, Subject. If a pack exists the card shows the price and how many papers it includes.
- Paid pack: Razorpay (the platform admin's keys, same as Paid plans). After the payment is verified the files open. Free packs (price 0) open straight away for signed-in users.
- **Platform admin > Papers and books** sets everything: create a pack (type, board, class, subject), the **price**, and for papers **how many years the price shows (latest 1 to 10)**. Upload the PDFs (paper year picks from the last 10 years), switch a pack on or off, see sales.
- Files are stored in `server/private/library` (not a public folder). They are sent only to a signed-in person who paid, never cached.
- The viewer draws the pages on screen. No download link, no print, no copy, no right-click, the usual save/print/screenshot keys are blocked, the pages blur when the window loses focus, and the reader's name and email are written faintly on every page.
  A phone camera or screen recorder cannot be stopped by any website. For real screenshot blocking on phones, wrap the site in an app with Android FLAG_SECURE.
- One click = one Razorpay order (a still-open order for the same pack is reused), and a pack cannot be bought twice.
- Hosting note: if your host wipes the disk on every deploy (Render free, Railway without a volume), attach a persistent disk at `server/private` or the uploaded PDFs will disappear.

**Fixes**
- After "Add fee" (and Add class, Razorpay keys) all fields are emptied.
- Clicking 4 or 5 times now adds ONE fee. The button shows "Saving…" and extra clicks are ignored. The same guard is on notices, homework, grades forms.
- Success and error messages are a popup fixed at the top of the screen, always visible, on every page.

New npm package in client: `pdfjs-dist` (run `npm install` in `client`). No new .env keys.
