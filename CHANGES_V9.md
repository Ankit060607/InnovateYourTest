# Version 9: Hostinger-ready fixes

**Deployment**
- New root `package.json` + `server.js` (start file). One `npm install`, one start command. Works on Hostinger Node.js apps, VPS and locally.
- `client/dist` (the built website) is included, so no build step is needed on the host.
- `server/src/env.js`: `.env` is found whatever folder the app starts from; Hostinger panel variables win over the file.
- Server now starts listening first and connects to MongoDB in the background, retrying every 10 s (before, one failed connection killed the app). `/api/health` shows status.
- Crash protection (`unhandledRejection`), clear 503 while the database is not ready, JSON 404 for unknown `/api` paths, safe error messages in production, caching headers, basic security headers.
- `trust proxy` set for Hostinger's proxies.

**Payments and Paid plan**
- NEW Razorpay webhook (`/api/razorpay/webhook`, needs `RAZORPAY_WEBHOOK_SECRET`): a payment is never lost when the customer closes the browser. Browser verify and webhook share one atomic `settlePlanPayment`, so months are never added twice. Also confirms paper-pack purchases.

**Bug fixes**
- OTP limit was 20 requests per hour per IP for everybody, which locks users out behind a shared proxy IP. Now 120 per IP and 10 per email per hour; the limiter no longer grows forever.
- Mail sending had no time limit (OTP screen could hang). Added connection timeouts and a fresh connection after a failure.
- `lastActive` write in the auth check could crash the app on a database error.
- Weekly parent summary timer: no longer crashes on errors and runs once per Sunday.
- Library PDF upload body was read before login was checked (40 MB for anyone). Now only the platform admin reaches it.
- `LIBRARY_DIR` option to keep uploaded PDFs outside the app folder.
- Missing `.env.production.example` mention fixed.

See `HOSTINGER_GUIDE.md` for the steps.
