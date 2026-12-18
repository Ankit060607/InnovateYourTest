# Live karne ki poori guide (Hinglish)

Is guide ko upar se neeche follow karein. Har step ke saath link diya hai.

## Login kaise kaam karta hai (final)
- **Sabke liye OTP sirf email par jata hai:** student, staff, school/college, self learner aur platform admin.
- **Student:** sirf EMAIL se login (jo email school ne admission par bhara hai). OTP usi email par aata hai. Student banate waqt email dena zaroori hai.
- **Baaki sab:** apna email daalo, OTP usi par aata hai.
- Sahi OTP daalte hi email verify ho jata hai.
- Koi test mode nahi hai. OTP kabhi screen par ya server log me nahi dikhta. OTP bhej nahi paye to login page error dikhata hai.
- WhatsApp aur SMS login me use nahi hote. Isliye inke keys (WHATSAPP_*, SMS_PROVIDER, ...) `.env` me nahi chahiye.
- **SMTP_PASS (Gmail App Password) ke bina koi bhi login nahi kar payega.**

## Part A: Accounts banayein (ek baar)
| Kaam | Link |
|---|---|
| Domain kharidein (GoDaddy / Namecheap / Hostinger) | https://www.godaddy.com/en-in , https://www.namecheap.com , https://www.hostinger.in |
| Server (Ubuntu VPS): DigitalOcean (Bangalore) / AWS Lightsail (Mumbai) / Hetzner | https://www.digitalocean.com , https://lightsail.aws.amazon.com , https://www.hetzner.com |
| Database: MongoDB Atlas | https://cloud.mongodb.com |
| Gemini key (Free plan AI) | https://aistudio.google.com/apikey |
| ChatGPT / OpenAI key (Free plan backup) | https://platform.openai.com/api-keys |
| Claude key (Paid plan AI) | https://console.anthropic.com |
| Razorpay (payment) | https://dashboard.razorpay.com |
| Gmail App Password (email OTP) | https://myaccount.google.com/apppasswords |
| Brevo (bade scale par email) | https://www.brevo.com |
| Free SSL (server par chalta hai) | https://certbot.eff.org |

Server ke liye Ubuntu 22.04 ya 24.04, kam se kam 2 GB RAM lein. Mumbai ya Bangalore region lein, taaki India me tez chale.

## Part B: Keys badlein (leaked keys ko kabhi live me mat chalayein)
1. Atlas -> Database Access -> user ka password reset. Sirf letters aur numbers rakhein.
2. Atlas -> Network Access -> Add IP: server ka IP (shuruat me 0.0.0.0/0 bhi chalega).
3. Gemini ki purani key delete karke nayi banayein.
4. Do naye random secrets banayein (JWT_SECRET aur ENC_KEY):
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
   Ye command do baar chalayein, dono alag values.
5. Razorpay: KYC poora karke **Live Mode** ON karein, phir Settings -> API Keys se `rzp_live_...` key banayein.
6. Anthropic: Billing me credit daalein, **auto-reload** ON karein, monthly limit lagayein. Phir API key banayein.
7. Gmail: 2-Step Verification ON, phir App Password banayein (16 akshar).

## Part C: Domain ko server se jodein
1. Server banayein aur uska public IP note karein.
2. Domain ke DNS me do A record: `@` -> server IP, `www` -> server IP.
3. 5 se 30 minute rukein.

## Part D: Server setup (ek baar)
Apne computer se (IP aur domain badal lein):
```bash
# project ko server par bhejein (tar file wali folder se)
scp Olympiad_deploy.tar.gz root@SERVER_IP:/root/
ssh root@SERVER_IP

# server par
mkdir -p /var/www && cd /var/www
tar -xzf /root/Olympiad_deploy.tar.gz
mv Olympiad olympiad
bash /var/www/olympiad/deploy/setup-server.sh yourdomain.com you@gmail.com
```

## Part E: .env banayein
```bash
cp /var/www/olympiad/server/.env.example /var/www/olympiad/server/.env
nano /var/www/olympiad/server/.env
```
Har line bharein: MONGO_URI, JWT_SECRET, ENC_KEY, SITE_URL (`https://yourdomain.com`), GEMINI_API_KEY, ANTHROPIC_API_KEY, OPENAI_API_KEY, ADMIN_EMAIL, RAZORPAY live keys, SMTP_USER, SMTP_PASS.
Save: Ctrl+O, Enter, Ctrl+X.

Dhyan dein:
- `GEMINI_MODEL`: wahi naam rakhein jo AI Studio me dikhe (safe: gemini-2.5-flash).
- `WHATSAPP_TEMPLATE`: Meta me approved template ke naam se bilkul same.
- `.env` kisi ko na bhejein aur git me na daalein.

## Part F: Chalayein
```bash
cd /var/www/olympiad/server && npm install && npm run seed:admin
bash /var/www/olympiad/deploy/release.sh
certbot --nginx -d yourdomain.com -d www.yourdomain.com -m you@gmail.com --agree-tos --redirect
```
`seed:admin` platform admin banata hai (ADMIN_EMAIL se login). Library ke free book packs chahiye to ek baar `npm run seed:library` bhi chalayein.
Ab https://yourdomain.com kholein.

## Part G: Website ke andar setup (Platform admin login)
1. Login: ADMIN_EMAIL se (OTP email par aayega).
2. Plans and payments -> prices set karein (1 mahina, 3 mahine, ...).
3. Plans and payments -> Razorpay: agar .env me live keys hain to "Connected" dikhna chahiye.
4. Chat vault ka ID/password set karein (ya .env me CHAT_VAULT_ID, CHAT_VAULT_PASSWORD).

## Part H: Live test (isi order me)
1. Naya student register karein: email OTP aana chahiye.
2. Free practice test (Standard): Gemini se questions aane chahiye.
3. Paid plan ka sabse chhota plan khud kharidein: payment ke baad **My plan** page par start date, end date aur days left dikhne chahiye.
4. Claude AI test chalayein.
5. Platform admin se kisi college ka plan 4-5 din ke baad ka kar ke reminder popup/email check karein.
6. Plan ki date aaj ki karke dekhein ki Start dabane par plan window dobara khulti hai.
Test ke baad Razorpay Dashboard me us payment ko refund kar sakte hain.

## Part I: Rozana ka kaam
- Update karna: nayi files upload karke `bash /var/www/olympiad/deploy/release.sh`
- Logs: `pm2 logs olympiad`
- Restart: `pm2 restart olympiad`
- Backup: Atlas ke paid cluster me automatic backup ON rakhein. `server/private/library` folder ka bhi copy rakhein.
- Alerts: Anthropic, Google aur OpenAI dashboards par usage alert lagayein.

## Dhyan rakhne wali baatein
- Payment ka verification browser ke checkout ke baad hota hai. Agar customer ka paise kat jaye par browser band ho jaye, to plan active nahi hoga. Aisa ho to Razorpay me payment ID dekhkar Platform admin -> Plans and payments se uske college ko Paid ON kar dein (Activate now). Zyada payments hon to Razorpay webhook baad me jodna chahiye.
- Jitsi (video meeting) `meet.jit.si` testing ke liye hai. Zyada use par apna Jitsi ya JaaS lein.
