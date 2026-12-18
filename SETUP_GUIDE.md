# InnovateYourTest / Olympiad: Setup guide (Hinglish)

## 1. Is update me kya naya hai
| Cheez | Ab kaisa hai |
|---|---|
| AI | Sirf 2 plan. **Free = Gemini ya ChatGPT**, **Paid = Claude**. (`server/src/services/ai.js`) |
| Question bank | Khaali ho tab bhi chalta hai. Pehli baar student maange to AI class-level ke questions likh kar bank me daal deta hai. |
| College paid le to | College ke sabhi students aur staff ko Paid free mil jata hai, jab tak plan chalta hai. |
| College ka alag price | Platform admin → **Plans and payments → College-wise price**. Wahin se bina payment ke Paid ON bhi kar sakte hain. |
| Papers (auto) | Menu me **Sample papers (free)**: board, class, subject choose karo, AI poora paper + answer key bana deta hai. Koi payment ya upload nahi. |
| Books (auto) | `npm run seed:library` har board/class/subject ka free book pack bana deta hai (official NCERT/board link). |
| Email verify | Sign-up ke baad verify link mail hota hai. Email OTP se login karne par bhi email verified ho jata hai. |
| SMS OTP | Login me ab WhatsApp / SMS / Email teen option hain. |
| About us | `client/src/pages/About.jsx` naye company text ke saath. |

## 2. Aapko kya kya lena / banana hai
**Zaroori (free ya sasta)**
1. **Domain** innovateyourtest.com (agar pehle se hai to kuch nahi).
2. **MongoDB Atlas**: free M0 cluster. Connection string `MONGO_URI` me.
3. **Hosting**: Render / Railway / VPS. Free hosting so jati hai, real use ke liye paid VPS ya paid plan lo. Current price khud check karein.
4. **Gemini API key** (Google AI Studio): free tier hai. `GEMINI_API_KEY`.
5. **Claude API key** (console.anthropic.com): pay-per-use, pehle credit daalna padta hai. `ANTHROPIC_API_KEY`. Isi se Paid plan chalega.
6. **Email (SMTP)**: Gmail App Password (free) ya Brevo free plan. **Abhi aapki `.env` me `SMTP_PASS` placeholder hai (`PASTE-...`), isliye email abhi nahi ja rahi.** Asli password daalo.
7. **Razorpay** account (sign-up free, har payment par fee katti hai). Aapki `.env` me keys pehle se hain; live karne ke liye KYC poora karo.

**Optional**
8. **ChatGPT/OpenAI key**: Free plan me Gemini ke saath ya uski jagah. `OPENAI_API_KEY`.
9. **SMS OTP**: India me SMS ke liye **DLT registration** (sender ID + template) chahiye aur SMS free nahi hota. Provider chuno: 2Factor, Fast2SMS ya MSG91. Fees aur trial credit unki site par dekho, kyunki rate badalte rehte hain.
   Bina SMS ke bhi login chalta hai: **WhatsApp OTP + Email OTP**.
10. **WhatsApp Cloud API** (Meta): `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, template `innovate_otp`.

## 3. `.env` bharna (`server/.env`)
Aapki `.env` me naye keys khaali jod di gayi hain. Bharna hai:
- `ANTHROPIC_API_KEY` = Paid plan ke liye (abhi khaali hai).
- `SMTP_PASS` = asli Gmail App Password (abhi placeholder hai).
- `SMS_PROVIDER` = `2factor` ya `fast2sms` ya `msg91`, aur sirf usi provider ki key. Nahi chahiye to khaali chhod do.
- `OPENAI_API_KEY` = optional.
- `NODE_ENV=production` ho to login screen par test OTP nahi dikhta.

## 4. Chalane ke steps
```bash
cd server
npm install
npm run seed:admin        # platform admin banata hai (ADMIN_EMAIL se login)
npm run seed:library      # free book packs (ek baar)
npm run dev               # API http://localhost:5000

cd ../client
npm install
npm run dev               # website http://localhost:5173
```
Live ke liye: `cd client && npm run build`, phir `cd ../server && NODE_ENV=production npm start`.

## 5. Admin ka kaam (platform admin login)
1. **Plans and payments**: common prices set karo aur Razorpay connect karo.
2. **College-wise price**: college search karo, uske alag prices daalo, Save. Ya "Activate now" se bina payment Paid ON.
3. **Papers and books**: koi PDF upload karna ho to wahin se (optional, AI papers alag se free hain).
4. College Paid le (ya aap activate karo) to uske sabhi students/staff ko Paid apne aap mil jata hai.

## 6. Test kaise karein
1. Self learner banao → login → **Practice** → Standard (Gemini/ChatGPT se).
2. Menu → **Sample papers (free)** → paper banao → Print.
3. Admin se kisi college ko "Activate now" do → us college ke student se login → Practice me **Claude AI** option bina payment chalna chahiye.
4. SMS: login screen par SMS choose karo. Keys na hon to OTP server terminal me dikhega (test mode).

## 7. Suraksha
`.env` me asli keys hain (Mongo, Gemini, Razorpay, SMTP). Is file ko kisi ke saath share na karein aur git me na daalein. Agar ye keys kahin bheji ho (chat, email, zip) to naye bana lo.


## Best free / cheapest AI models (checked 26 Nov 2026)
Put these in server/.env:
```
GEMINI_MODEL=gemini-3.8-flash                    # best FREE Gemini (free tier, no card)
GEMINI_FALLBACK_MODELS=gemini-3.6-flash,gemini-3.5-flash-lite   # tried when the first one hits its free limit
CLAUDE_MODEL=claude-haiku-5-5                    # cheapest Claude. Claude API has NO free tier (only a small signup credit)
CLAUDE_FAST_MODEL=claude-haiku-5-5
OPENAI_MODEL=gpt-5.4-mini                        # OpenAI API is not free; optional backup. Needs a positive balance
```
For better Paid-plan quality use `CLAUDE_MODEL=claude-sonnet-5-5`.
Free Gemini key: https://aistudio.google.com/apikey (should start with AIza). Free Gemini tier may use your prompts to improve Google products.
