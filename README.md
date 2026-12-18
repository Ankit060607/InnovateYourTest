# InnovateYourTest (MERN + Tailwind)

Website: **innovateyourtest.com**. Practice tests plus a full school and college ERP.

One website for a whole school or college.

**Who uses it**
- **Student**: created by the school (see below). Practice tests with solutions, marksheet (FA1, FA2, Mid Term, FA3, FA4, End Term), attendance, fees, and for colleges CGPA and grade sheet.
- **School or college**: add classes, mark attendance, enter marks from dropdowns or upload a CSV, print marksheets for the whole class, set fees, collect fees with its own Razorpay account.
- **Staff (teachers)**: sign up with their school or college, but **cannot log in until the school/college admin approves them**. After approval they can do the same work as the school login (attendance, marks, marksheets, homework, notices, analytics...), limited by the permissions the admin ticks for each person.
- **Platform admin**: sees every school, student, learner, staff member, attendance photo, notice, homework, enquiry, practice test, question and marksheet. One school at a time or all together.
- **Self learner**: practice only, no school needed. The only account a person can create for themselves besides staff and school sign-ups.

**Login**: everyone (students, staff, schools, self learners, admin) signs in with **email only**. Email is mandatory at sign-up and at student admission. The OTP always goes to that email. Questions go live right away. Staff need their school's approval (see below).

## Students: only the school creates them
- Nobody can register as a student on their own. The sign-up page has no student option, and the API refuses it (`POST /api/auth/register` with `role: student` returns an error).
- **School admin, or staff with the permission *Add new students (admission)*,** open **Students, Add student**. Name, roll number, mobile, email and class are required. The form also asks for the full A to Z record (personal, father, mother, guardian, address, previous school, health and emergency, transport, house, hobbies, photo). Staff fill what they know. All of it is optional except the five required fields.
- The student gets a **Student ID** (like `IYT26048213`). A printable admission slip shows the ID and the login mobile number. A welcome email is also sent if SMTP is set.
- **Student login**: the email the school entered at admission, then an OTP on that email.
- **After login the student opens *My profile*** and can fill or change everything **except name, roll number, mobile and email**. These four are locked. Only staff with the permission *Edit any student detail* (and the admin) can change them, and they can edit every other detail too.
- A profile-completeness bar shows on the student's dashboard until the profile is 100% filled.
- The list of details is in `server/src/data/studentFields.js`. Add or remove a field there and both the staff form and the student page change by themselves.
- Existing staff accounts keep the permissions they already had. Open **Staff, What they can do** and tick *Add new students* for the people who do admissions.
- Two students cannot share one email address (the email is also unique across all accounts).

## Different questions for different students
A question given to one student is reserved for **10 minutes** (`QUESTION_COOLDOWN_MIN` in `.env`) and is not given to any other student. Ten students starting the same subject within ten minutes get ten different sets. The reservation is one atomic database update per question, so two students can never receive the same question even at the same instant. If the bank has too few free questions, new ones are written by AI right away. A student also never sees the same question twice.

## Public website
- `/` home page, `/schools` school directory, `/school/<id>` public page of each school (news, notices, downloads, results, achievements, vacancies, events, admission enquiry), `/enquiry` admission enquiry.
- The **Book a free demo** form on the home page saves to the database. The platform admin reads it under **Demo requests**.
- The numbers strip on the home page is live from the database (nothing is made up).

> **Hostinger?** Follow `HOSTINGER_GUIDE.md` (zip upload, no build needed).

## Put it live on innovateyourtest.com
1. **Database**: create a free cluster on MongoDB Atlas. Copy the connection string into `MONGO_URI`.
2. **Server host**: Render, Railway or a VPS. Build command: `cd client && npm install && npm run build && cd ../server && npm install`. Start command: `cd server && NODE_ENV=production npm start`.
3. **Environment variables** (host settings): everything in `server/.env.example`. At minimum `MONGO_URI`, `JWT_SECRET` (long random text), `NODE_ENV=production`, `GEMINI_API_KEY`, `ENC_KEY`, `ADMIN_EMAIL`, `ADMIN_WHATSAPP`, `SITE_URL=https://innovateyourtest.com`. For OTP: the WhatsApp keys, and SMTP settings for email OTP.
4. Run `npm run seed:admin` once (the host's shell) to create the platform admin.
5. **Domain**: in the host, add `innovateyourtest.com` and `www.innovateyourtest.com` as custom domains. At your domain registrar add the DNS records the host shows you. HTTPS is automatic on these hosts, and the camera needs HTTPS.
6. In Meta WhatsApp Manager create the OTP template named `innovate_otp` (or change `WHATSAPP_TEMPLATE`).


## Run it on your computer
You need Node 18+ and MongoDB running locally (or a free MongoDB Atlas link).

```bash
cd server
cp .env.example .env        # fill GEMINI_API_KEY, ENC_KEY, ADMIN_EMAIL, ADMIN_WHATSAPP, JWT_SECRET
npm install
npm run seed:admin          # creates the platform admin
npm run dev                 # API on http://localhost:5000

cd ../client                # in a second terminal
npm install
npm run dev                 # website on http://localhost:5173
```
With no WhatsApp or SMTP keys the OTP is shown on the login screen (test mode).

## Put it live (one server)
```bash
cd client && npm install && npm run build      # makes client/dist
cd ../server && npm install && NODE_ENV=production npm start
```
The server also serves the website from `client/dist`, so one Node process is the whole site.
Use MongoDB Atlas for the database. Good hosts: Render, Railway, or a VPS. Set the same variables from `.env.example` in the host's settings.
Before going live: set `NODE_ENV=production` (hides test OTPs), use a long random `JWT_SECRET`, and add the real WhatsApp keys.

## How the main features work
- **Practice tests**: the student picks class, subject, chapter and 10 to 50 questions (or types "class 10 maths 50 questions"). Unseen questions come from the bank first. If there are not enough, Gemini (free plan) or Claude (premium plan) writes new ones that follow the school-curriculum chapter. Class, subject and chapter lists are in `server/src/data/curriculum.js`.
- **Marksheets**: the school picks class, exam, subject, max marks and types marks, or uploads a CSV (`rollNo,subject,marks,max`). Total, percentage, grade and class rank are calculated. Grade bands are in `gradeOf` in `server/src/routes/erp3.js`.
- **College grades**: grade scale is in `server/src/routes/erp2.js` (`POINTS`).
- **Roll numbers**: set by the school when the student is added. Staff can change them in Students or in Enter marks, Roll numbers.

## Staff login, approval and permissions
1. Staff open **Create an account**, choose **Staff**, pick their school or college (it must already be registered on InnovateYourTest) and send the request.
2. They see "Request sent". Trying to sign in before approval shows: *"Your account is waiting for approval from your school or college."*
3. The school/college admin sees a banner on the home page and the **Staff** page. **Approve** or **Decline**, and tick what that person may do (**What they can do**).
4. After approval the staff member signs in with the normal OTP. Their menu shows only what they are allowed to use.
5. The admin can **Block** a staff member at any time. They are signed out on their next request. The platform admin can do all of this for every school.

Permissions (`server/src/data/permissions.js`): view students, add students, edit any student detail, mark attendance, see attendance reports, enter marks, marksheets, courses and grades, homework, notices and events, analytics, question bank, see unpaid fees, add fees, add classes, admission enquiries.
Recommended default for new staff: everything except *add fees*, *add classes* and *admission enquiries*. **Razorpay keys, approving staff and changing permissions are admin-only and can never be given to staff.**

## Camera attendance
- **Staff**: Mark attendance, tap absent students, press **Submit attendance**. The camera opens, the staff member takes the class photo (date and time are printed on it), then the **Submit** button appears. Submitting sends the attendance and photo to the school admin and the platform admin at once.
- **Staff check-in**: *My check-in* lets a staff member check in once a day with a selfie.
- **Where it shows**: *Attendance reports* (school admin, staff with that permission, platform admin). The list refreshes by itself every 30 seconds. Each row opens the photo and the present/absent list.
- The browser only opens the camera on **https** (or localhost). On plain http, or if the camera is blocked, staff can use their phone camera app instead; those photos are marked **Phone upload** so the admin can tell them from live photos.
- Photos are stored in MongoDB as small JPEGs (about 50 KB each). For thousands of schools, move them to S3 or similar.

## Features taken from school websites
Notice board (notices, news, circulars, downloads, results), events calendar, homework, and a public **admission enquiry** form at `/enquiry` whose enquiries reach the school. Students see notices and homework on their dashboard.

## Step-by-step solutions
Practice-test solutions are written like a student's notebook, one step per line: **Given, To find, Formula, Step 1, Step 2, Step 3, Check, Answer**. New questions are generated in this format (`server/src/services/ai.js`). Older one-paragraph solutions are split into steps automatically when shown.

## Add the school chains
`server/data/up_school_chains.csv` lists the Uttar Pradesh school chains (CMS, DPS, LPS, Jaipuria, Amity, GD Goenka, Millennium, SKD, Rani Laxmi Bai, Indirapuram) so they appear in the school search. Check the campus names before going live. Load them with `cd server && npm run import -- data/up_school_chains.csv school`.
