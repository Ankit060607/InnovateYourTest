# Hostinger par live karne ki guide (Hinglish)

Is folder me website pehle se **build** ki hui hai (`client/dist`). Hostinger par sirf zip upload karke chalana hai. Koi build command nahi chahiye.

## 0. Pehle ye dekh lein: kaunsa Hostinger plan?
- **Business / Cloud web hosting** ya **VPS**: Node.js chalta hai. Ye guide in ke liye hai.
- **Single / Premium** (sasta) plan me Node.js app nahi chalta. hPanel me *Websites > Add website > Node.js Apps* ka option dikhna chahiye. Nahi dikhe to plan upgrade karein ya VPS lein.
- VPS lene par `DEPLOY_GUIDE.md` aur `deploy/` folder ki scripts bhi use ho sakti hain.

## 1. MongoDB Atlas (database) ek baar set karein
1. Atlas -> **Network Access** -> *Add IP Address* -> **Allow access from anywhere (0.0.0.0/0)**. Hostinger ke shared IP badalte rehte hain, isliye ye zaroori hai. Iske bina site chalegi par har page "server is starting" dikhayega.
2. `MONGO_URI` ka password sirf letters aur numbers wala hona chahiye (abhi sahi hai).
3. Dhyan: abhi `MONGO_URI` ke end me database naam nahi hai, to data Atlas ke `test` database me ja raha hai. Aapka purana data wahi hai, isliye maine isse nahi badla. Naya clean database chahiye to URI me `.../innovateyourtest?retryWrites=true&w=majority` jaisa naam daalein (purana data nahi dikhega).

## 2. Hostinger par upload
1. hPanel -> **Websites -> Add website -> Node.js Apps**.
2. **Upload your website files** -> `InnovateYourTest_Hostinger.zip` choose karein (zip ke andar `package.json` aur `server.js` sabse upar hone chahiye, jaisa diya gaya hai).
3. Settings:
   - Framework: **Express.js** (ya Other)
   - Node.js version: **20 ya 22**
   - Entry file / Start file: **server.js**
   - Build command: khali chhod dein, ya `npm run build` (ye sirf check karta hai ki build maujood hai)
   - Install command: `npm install`
4. **Environment variables**: zip ke andar `server/.env` pehle se bhari hui hai, to kuch dobara likhne ki zaroorat nahi. Agar aap secrets panel me rakhna chahein, to wahi naam/values panel me daalein (panel ki value file se upar chalti hai).
5. **Deploy** dabayein. 1-2 minute baad `https://aapka-domain/api/health` kholein. `{"ok":true,"db":"connected"...}` dikhna chahiye.
   - `db` me "connecting" ya "database error" aaye to Atlas Network Access (step 1) dekhein.

## 3. Domain aur HTTPS
- Domain Hostinger se liya hai to Node.js app ko us domain se jodein, SSL (free) ON karein.
- `SITE_URL` abhi `https://innovateyourtest.com` hai (`server/.env`). Domain alag ho to use badal dein. Email verify link aur reminder mail isi se bante hain.
- Camera wale features ke liye HTTPS zaroori hai.

## 4. Pehla login (platform admin)
`ADMIN_EMAIL` se login karein. Admin account pehli OTP request par apne aap ban jata hai (seed command ki zaroorat nahi). OTP is email par aata hai.

## 5. Payment (Razorpay): abhi TEST mode hai
`RAZORPAY_KEY_ID` abhi `rzp_test_...` hai, matlab asli paisa nahi katega. Live karne ke liye:
1. Razorpay Dashboard me KYC poori karke **Live Mode** ON karein, **API Keys** se `rzp_live_...` key banayein.
2. Platform admin login -> **Plans and payments -> Razorpay** me dono keys daalein (ya `server/.env` / Hostinger env me `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` badlein).
3. **Webhook (zaroor lagayein):** Razorpay Dashboard -> Account & Settings -> **Webhooks -> Add new webhook**
   - URL: `https://aapka-domain/api/razorpay/webhook`
   - Secret: `server/.env` me jo `RAZORPAY_WEBHOOK_SECRET` hai, bilkul wahi
   - Events: **payment.captured** aur **order.paid**
   
   Isse agar customer payment karke browser band kar de, tab bhi Paid plan (ya papers pack) apne aap active ho jata hai. Pehle aisa nahi hota tha.
4. Pehle sabse chhota plan khud kharidkar test karein, phir Razorpay me refund kar dein.

## 6. Paid plan kaise chalta hai (ab bhi wahi, bas pakka kiya)
- Payment hone par plan turant ON hota hai: **My plan** page par start date, end date, days left dikhta hai.
- Plan khatam hone ki date nikalte hi har request par server use Free maan leta hai (kuch bhi cache nahi rehta 1 minute se zyada). Har minute background check bhi chalta hai jo "plan ended" popup/email bhejta hai.
- End se `PLAN_REMIND_DAYS` (5) din pehle reminder (popup, email, banner).
- Plan khatam hone se pehle renew karne par naye mahine purani end date ke baad jodte hain.
- Zyada sure hone ke liye: platform admin -> Plans and payments -> **Activate now** se kisi college ko manually Paid ON kar sakte hain.

## 7. Email OTP
- Abhi Gmail App Password (`SMTP_PASS`) use ho raha hai. Ye Hostinger par chalta hai.
- Behtar delivery ke liye apne domain ka email banakar Hostinger SMTP use karein: `SMTP_HOST=smtp.hostinger.com`, `SMTP_PORT=465`, `SMTP_USER=noreply@aapka-domain`, `SMTP_PASS=mailbox ka password`.
- OTP na aaye to Hostinger **Logs** me "Mail NOT sent" / "OTP email failed" dekhein, ya `npm run check` chalayein.

## 8. Uploaded PDFs (papers/books) ko surakshit rakhein
PDFs `server/private/library` me save hoti hain. Agar aap kabhi poora zip dobara upload karein to ye folder overwrite ho sakta hai. Isse bachne ke liye app folder ke bahar ka folder banakar env me `LIBRARY_DIR=/home/uXXXXXXXXX/library_files` set karein. Backup bhi rakhein.

## 9. Live test list (isi order me)
1. `/api/health` -> db connected.
2. Naya school/college register -> platform admin se approve -> OTP login.
3. School se student add -> student OTP login -> Free practice test (Standard AI).
4. Paid plan khareed -> My plan page par dates -> Premium AI test.
5. Platform admin -> kisi college ka plan 4-5 din baad ka karke reminder dekhein.
6. Library me ek paper pack kharidkar dekhein.

## 10. Zaroori suraksha baatein
- Aapki `.env` ki keys (Atlas, Gemini, Claude, OpenAI, Razorpay, Gmail) is chat/zip me share hui hain. Live jaane se pehle **sab naye bana lein** (DEPLOY_GUIDE.md ka Part B). Pehle `JWT_SECRET` aur `ENC_KEY` bhi naye bana sakte hain, par `ENC_KEY` badalne par pehle se save hui school Razorpay keys dobara daalni padengi.
- `server/.env` kabhi public folder / GitHub me na daalein. Is app me `express.static` sirf `client/dist` serve karta hai, to `.env` bahar se nahi khulti.

## Update karna ho to
Sirf badli hui files upload karein ya naya zip dalein, phir Hostinger me app **Restart** karein. `client/src` badalne par pehle apne computer par `npm run build:force` chalakar `client/dist` nayi banayein.
