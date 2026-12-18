# V4 changes

**Fees**
- Add a fee for the whole class OR only selected students (student-wise). Many more fee types + quick amounts + quick due dates.
- Late submission fee: fixed amount once overdue + amount per extra day. Students see it added to what they pay, and Razorpay charges the total.
- Staff (with "fees.manage") can ADD fees. Only the college admin can EDIT / DELETE / "Undo for class", and must give a reason (dropdown). Paid fees are locked.
- Fee change log shows who changed what and why.
- Fixed: "Fees not yet paid" showed "–" for Student and Class.

**Payslips**: only the college admin can add / edit / delete / mark paid (reason required). Staff only read. Net pay is automatic. One payslip per staff per month.

**AI**: ChatGPT added (OPENAI_API_KEY). Gemini, ChatGPT, Claude each have a time limit and automatic fallback.
Exact question count (5-50). Smaller parallel batches = faster. Background top-up makes the next test instant.
Assistant never gets stuck: support numbers are instant, 25s limit, "Try again" button, no refresh needed.

**Plans**: expire exactly after the months bought (1 month = 1 month ...), checked every minute and on every request, 3-day reminder mail, days left shown. Buying again adds time after the current end date.
Pricing card now shows the real monthly price (the old "from 750" was the cheapest per-month rate of the 1-year plan).

**Front page**: sample questions are random on every refresh + "New questions" button, "How it works", live price line.
**Dropdowns**: fee type/amount/due date, payslip month/staff, leave type/reason, library category, transport vehicle/fee, assets category/location/condition, PTM time/places, timetable period/time/subject.

Setup: copy server/.env.example to server/.env. Add at least one of GEMINI_API_KEY, OPENAI_API_KEY, ANTHROPIC_API_KEY.
