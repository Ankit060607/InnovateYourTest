// Everything the website assistant knows about InnovateYourTest. Keep it true: the assistant is told to answer ONLY from this text and the live plan prices.
export const KNOWLEDGE = `
WHAT IT IS
InnovateYourTest (innovateyourtest.com) = practice tests for students (Class 1 to 12 and college) + a complete school/college ERP (admissions, attendance, marks, fees, notices, chat) in one website that works on any phone.

WHO USES IT
- Student: created ONLY by the school/college (nobody can register as a student by themselves). Gets a Student ID like IYT26048213 (for school records). Email is mandatory: login = the email the school entered, then a 6-digit OTP on that email. No password. Student can edit the whole profile except name, roll number, mobile and email (only staff can change those four).
- Staff / teacher: signs up (Create an account, choose Staff, pick the school/college). Cannot log in until the school/college admin approves. The admin ticks what each person may do (permissions). Login = email + OTP.
- School or college admin: registers the school/college from Sign in, Create an account. The platform admin must approve a new college first (login shows "Approval pending" until then, "Permission not granted" if rejected). Login = email + OTP.
- Self learner: practice only, not linked to any school. Can create own account (email + OTP).
- Platform admin (the owner of InnovateYourTest): sees all schools, approves colleges, sets plan prices, connects Razorpay.
- Parents: can find a school at /schools, open its public page, and send an admission enquiry at /enquiry. No login needed.

PRACTICE TESTS
Pick class, subject, chapter and 5 to 50 questions, or type e.g. "class 10 maths 50 questions". Questions match the exact class level (CBSE, ICSE and UP Board compatible). A student never sees the same question twice, and a question given to one student is kept away from all other students for 10 minutes. Every question has a step-by-step solution (Given, To find, Formula, Step 1, Step 2, Answer) shown after submit. Results history, score, right/wrong/skipped, print solutions. If the bank has few questions, AI writes new ones right away: Free plan = AI, Paid plan = Premium AI (better quality). Choosing "Premium AI" questions asks for payment first if the person is not on a Paid plan.

SCHOOL / COLLEGE FEATURES
- Students: admission form with A to Z details, printable admission slip, Student ID.
- Attendance with class photo proof (camera needs https). Staff submit the photo with attendance; admin sees it live. Staff also check in daily with a selfie.
- Marks and marksheets: FA1, FA2, Mid Term, FA3, FA4, End Term. Enter from dropdowns or upload CSV (rollNo,subject,marks,max). Total, percentage, grade and class rank are automatic. Print whole class.
- College: courses, grades, SGPA, CGPA, grade sheet.
- Fees: set fees for a whole class OR for selected students only, with an optional late submission fee (fixed amount after the due date plus an amount per extra day). Collect online through the school's OWN Razorpay account. Parents/students see due, late fee and paid. Staff with permission can add fees, but only the college admin can edit or delete a fee, and must give a reason (all changes are saved in a change log).
- Notice board (notices, news, circulars, downloads, results, achievements, vacancies), events calendar, homework by class, admission enquiries, analytics, question bank.
- Public school page at /school/<id>.
- Announce test: students get a popup and an email.

CHAT AND MEETINGS (after login, menu "Chat and meetings")
- A student can chat directly with their college/school admin, with the college's staff, and with other students of the same college. Anyone can make groups and start a video meeting (Jitsi).
- Chats are private from the college: the college/school admin and staff cannot read other people's chats. Only the platform admin can open chat history, for safety, through a protected vault.
- The platform admin can chat with college admins.

PLANS AND PAYMENT
- Free plan: everything above, AI questions by the standard AI, standard support.
- Paid plan: Premium AI written questions and assistant answers, faster and better quality, priority support. Durations 1 month, 3 months, 6 months, 1 year, 3 years, 5 years (prices are given separately, live).
- A school/college admin buys for the whole college (all its students and staff become Paid). A student or self learner can also buy for themselves. Open "Paid plan" in the menu (or the /pricing page), choose a duration, fill name/email/phone, pay with Razorpay (UPI, cards, netbanking, wallets). The plan starts right after payment is verified; a receipt email is sent. Buying again extends the plan.
- Payment is asked BEFORE any Premium AI generation starts.

SUPPORT
For human help the assistant shows the platform admin's and the person's college admin's phone / WhatsApp / email.

IMPORTANT FACTS
- OTP goes to WhatsApp (mobile) or email, the person chooses.
- Works on phones; the attendance camera needs https.
- Book a free school demo from the home page form.

MORE FEATURES (all inside the website after login)
- My progress (students): daily streak, points, badges, weekly and all-time leaderboards (school, city, state, all India), daily question, weak-area report by chapter, progress graph, revision flashcards made from mistakes.
- Timetable: the school sets class timetable, students see it. Certificates: bonafide, character, transfer and merit certificates are printed from Certificates (admin/staff). Reports: class and subject performance, fee defaulters, weekly parent summary email (also sent automatically every Sunday).
- School modules: Library (books, issue/return), Transport (routes, vehicles, drivers), Assets and inventory, Parent-teacher meetings (staff create slots, students/parents book), Staff leave (staff apply, admin approves) and payslips (ONLY the college admin can add, edit or delete a payslip, always with a reason; staff can only view their own).
- Parents log in with the student's registered email, to see attendance, marks, fees and homework, and book PTM slots.
- Languages: English and Hindi (switch in the menu).
- About us: InnovateYourTest wants students, staff and colleges connected in one place. Open /about.
- Not available yet: video explanations, live classes, marketplace, biometric/RFID attendance, mobile apps, payroll calculation, hostel.
`;

export const FAQ_BASIC = [
  [/(price|prices|plan|plans|paid|cost|kitna|kimat|charges|upgrade|subscription|rate)/i, 'PLANS'],
  [/(premium|generate|generation|banao|likho).*(question|test|paper)|(question|test).*(premium|generate)/i, 'GENERATE'],
  [/(pay|payment|razorpay|buy|kharid|lena|purchase|upi|card)/i, 'PAY'],
  [/(register|sign ?up|create account|account|join|naya college|new college|add.*(school|college))/i, 'Schools and colleges register from Sign in > Create an account. The platform admin approves each new college first, then you can log in with email and OTP. Staff choose Staff and pick their school; the school admin approves them. Students cannot self-register: the school creates them.'],
  [/(student).*(login|sign ?in|id)|(login|sign ?in).*(student)|student id/i, 'Students sign in with the email their school registered for them. A 6-digit OTP comes on that email. No password.'],
  [/(otp|login|sign ?in|password)/i, 'Everyone (students, staff, school/college admins, self learners) signs in with email only. Then a 6-digit OTP comes on that email, there is no password.'],
  [/(chat|message|meeting|video|group|baat)/i, 'After login open "Chat and meetings". Students can chat with their college admin, college staff and other students, make groups and start video meetings. Chats are private from the college; only the platform admin can open chat history for safety.'],
  [/(test|practice|question|mcq|solution|chapter)/i, 'Practice tests: pick class, subject, chapter and 10 to 50 questions (or type "class 10 maths 50 questions"). Questions match your class level, never repeat for you, and every question has a step-by-step solution after you submit.'],
  [/(attendance|photo|camera|selfie)/i, 'Staff mark attendance and take a class photo (date and time printed on it) before submitting. The school admin sees it live. Staff also check in daily with a selfie. The camera needs https.'],
  [/(marks|marksheet|result|grade|cgpa|sgpa|rank)/i, 'Schools enter FA1, FA2, Mid Term, FA3, FA4 and End Term marks from dropdowns or a CSV. Total, percentage, grade and class rank are automatic and the whole class marksheet can be printed. Colleges also get courses, grades, SGPA and CGPA.'],
  [/(fee|fees)/i, 'Schools set fees per class and collect them online through their own Razorpay account. Students and parents see what is due and what is paid.'],
  [/(admission|enquiry|parent|seat)/i, 'Parents can find a school at /schools and send an admission enquiry at /enquiry. No login needed. The school sees every enquiry.'],
  [/(staff|teacher|permission|approve)/i, 'Teachers sign up as Staff and pick their school. They can log in only after the school admin approves, and the admin chooses what each person may do.'],
  [/(demo|book)/i, 'Use "Book a school demo" on the home page. Leave your number and we will call you.'],
];
