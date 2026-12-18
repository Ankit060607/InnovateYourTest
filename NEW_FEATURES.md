# New features added

1. **AI Assistant** (bottom-right on every page, public and after login). Answers questions; when someone asks for support it shows the platform admin's and the college admin's phone / WhatsApp / email. Free colleges use Gemini, paid colleges use Claude.
2. **Chat like Teams** (menu: Chat and meetings): everyone in the same college can chat one-to-one, make groups, and start a **video meeting** (Jitsi). Full chat history is visible only to the college admin (menu: Chat history) and the platform admin.
3. **Announce test** (admin, or staff with the "post notices" permission): every student gets a popup inside the website plus an email.
4. **College approval**: a new college is "pending". Login shows "Approval pending ... contact administration (ADMIN_EMAIL / ADMIN_WHATSAPP)". If rejected it shows "Permission not granted". The platform admin approves or rejects in the **Approvals** page.
5. **Paid plans**: platform admin sets the price of 1 month, 3 months, 6 months, 1 year, 3 years, 5 years (menu: Plans and payments). College admin opens **Paid plan**, fills details, pays with the platform's Razorpay, plan activates after signature verification. Public page: /pricing

## server/.env (new keys)
ADMIN_EMAIL, ADMIN_WHATSAPP (shown to colleges), RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET (platform admin's Razorpay),
SMTP_* (for emails), GEMINI_API_KEY, ANTHROPIC_API_KEY, JITSI_DOMAIN (optional).

## Run
cd server && npm install && npm run seed:admin && npm start
cd client && npm install && npm run build   (the server serves client/dist)
