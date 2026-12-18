import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LibraryButtons from '../components/LibraryButtons.jsx';
import LoginsMenu from '../components/LoginsMenu.jsx';
import { api, getUser } from '../api.js';
import { Icon, Logo, Solution, Notice } from '../ui.jsx';

// A different set of 3 sample questions is picked every time the page opens
const POOL = [
  { tag: 'Class 10 · Mathematics · Quadratic Equations', q: 'If one root of x² − 5x + k = 0 is 2, what is the value of k?', o: ['3', '6', '−6', '10'], a: 1,
    why: ['Given: x² − 5x + k = 0 and one root is x = 2.', 'To find: the value of k.', 'Step 1: Put x = 2 in the equation: (2)² − 5(2) + k = 0', 'Step 2: 4 − 10 + k = 0', 'Step 3: −6 + k = 0, so k = 6', 'Check: x² − 5x + 6 = (x − 2)(x − 3), roots are 2 and 3.', 'Answer: k = 6 (option B)'].join('\n') },
  { tag: 'Class 8 · Science · Force and Pressure', q: 'A force of 50 N acts on an area of 0.5 m². What is the pressure?', o: ['25 Pa', '100 Pa', '50 Pa', '0.01 Pa'], a: 1,
    why: ['Given: Force F = 50 N, Area A = 0.5 m².', 'To find: Pressure P.', 'Formula: P = F ÷ A', 'Step 1: P = 50 ÷ 0.5', 'Step 2: P = 100', 'Answer: 100 Pa (option B). One pascal is one newton per m².'].join('\n') },
  { tag: 'Class 12 · Physics · Current Electricity', q: 'A 12 V battery drives current through a 4 Ω resistor. What is the current?', o: ['48 A', '0.33 A', '3 A', '8 A'], a: 2,
    why: ['Given: Voltage V = 12 V, Resistance R = 4 Ω.', 'To find: Current I.', 'Formula: Ohm’s law, I = V ÷ R', 'Step 1: I = 12 ÷ 4', 'Step 2: I = 3', 'Answer: 3 A (option C)'].join('\n') },
  { tag: 'Class 9 · Science · Motion', q: 'A car moves 120 km in 2 hours. What is its average speed?', o: ['240 km/h', '60 km/h', '120 km/h', '30 km/h'], a: 1,
    why: ['Given: Distance = 120 km, Time = 2 h.', 'To find: Average speed.', 'Formula: Speed = Distance ÷ Time', 'Step 1: Speed = 120 ÷ 2', 'Step 2: Speed = 60', 'Answer: 60 km/h (option B)'].join('\n') },
  { tag: 'Class 7 · Mathematics · Simple Equations', q: 'Solve for x: 3x + 5 = 20', o: ['3', '5', '8', '15'], a: 1,
    why: ['Given: 3x + 5 = 20.', 'To find: x.', 'Step 1: Subtract 5 from both sides: 3x = 15', 'Step 2: Divide both sides by 3: x = 5', 'Check: 3(5) + 5 = 20', 'Answer: x = 5 (option B)'].join('\n') },
  { tag: 'Class 6 · Mathematics · Fractions', q: 'What is 3/4 + 1/4?', o: ['4/8', '1', '3/16', '1/2'], a: 1,
    why: ['Given: 3/4 and 1/4 have the same denominator.', 'To find: their sum.', 'Step 1: Add the numerators: 3 + 1 = 4', 'Step 2: Keep the denominator: 4/4', 'Step 3: 4/4 = 1', 'Answer: 1 (option B)'].join('\n') },
  { tag: 'Class 10 · Physics · Light', q: 'A concave mirror has focal length 15 cm. What is its radius of curvature?', o: ['7.5 cm', '15 cm', '30 cm', '45 cm'], a: 2,
    why: ['Given: Focal length f = 15 cm.', 'To find: Radius of curvature R.', 'Formula: R = 2f', 'Step 1: R = 2 × 15', 'Step 2: R = 30', 'Answer: 30 cm (option C)'].join('\n') },
  { tag: 'Class 11 · Mathematics · Sets', q: 'If A has 3 elements, how many subsets does A have?', o: ['3', '6', '8', '9'], a: 2,
    why: ['Given: n(A) = 3.', 'To find: number of subsets.', 'Formula: A set with n elements has 2ⁿ subsets.', 'Step 1: 2³ = 8', 'Answer: 8 (option C)'].join('\n') },
  { tag: 'Class 8 · Mathematics · Percentage', q: 'A shirt costs ₹800. It is sold at 25% discount. What is the selling price?', o: ['₹200', '₹600', '₹775', '₹650'], a: 1,
    why: ['Given: Price = ₹800, discount = 25%.', 'To find: selling price.', 'Step 1: Discount = 25% of 800 = ₹200', 'Step 2: Selling price = 800 − 200 = ₹600', 'Answer: ₹600 (option B)'].join('\n') },
  { tag: 'Class 12 · Chemistry · Solutions', q: 'The molarity of a solution containing 4 g NaOH (M = 40) in 500 mL is:', o: ['0.1 M', '0.2 M', '0.5 M', '2 M'], a: 1,
    why: ['Given: 4 g NaOH, M = 40 g/mol, volume = 0.5 L.', 'To find: Molarity.', 'Formula: Molarity = moles ÷ volume in litres', 'Step 1: Moles = 4 ÷ 40 = 0.1', 'Step 2: Molarity = 0.1 ÷ 0.5 = 0.2', 'Answer: 0.2 M (option B)'].join('\n') },
  { tag: 'Class 9 · Mathematics · Triangles', q: 'The angles of a triangle are in the ratio 1 : 2 : 3. What is the largest angle?', o: ['60°', '90°', '120°', '30°'], a: 1,
    why: ['Given: Angles in ratio 1 : 2 : 3.', 'To find: largest angle.', 'Formula: Sum of angles of a triangle = 180°', 'Step 1: 1 + 2 + 3 = 6 parts', 'Step 2: One part = 180° ÷ 6 = 30°', 'Step 3: Largest = 3 × 30° = 90°', 'Answer: 90° (option B)'].join('\n') },
  { tag: 'Class 5 · Mathematics · Decimals', q: 'What is 2.5 × 4?', o: ['8', '10', '9.5', '6.5'], a: 1,
    why: ['Given: 2.5 and 4.', 'To find: the product.', 'Step 1: 25 × 4 = 100', 'Step 2: Put the decimal back (one place): 10.0', 'Answer: 10 (option B)'].join('\n') },
];


const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
const pick3 = () => shuffle(POOL).slice(0, 3);
let DEMO = pick3();

// The hero is the product itself: a question on ruled paper, marked with a red pen the moment you answer.
function Sheet() {
  const [i, setI] = useState(0), [pick, setPick] = useState(null);
  const d = DEMO[i], done = pick !== null, good = pick === d.a;
  return (
    <div className="relative rounded-sm border border-slate-300 bg-white shadow-[6px_8px_0_-2px_rgba(20,33,61,.12)]">
      <div className="flex gap-1.5 border-b border-slate-200 bg-slate-50 px-3 pt-2.5" role="tablist" aria-label="Sample questions">
        {DEMO.map((x, k) => (
          <button key={k} role="tab" aria-selected={i === k} onClick={() => { setI(k); setPick(null); }}
            className={`rounded-t-md border border-b-0 px-3 py-1.5 text-xs font-bold transition ${i === k ? 'border-slate-300 bg-white text-ink' : 'border-transparent text-slate-500 hover:text-ink'}`}>{x.tag.split(' · ').slice(0, 2).join(' ')}</button>))}
      </div>
      <div className="p-5 md:p-6">
        <p className="text-xs text-slate-500">{d.tag}</p>
        <p className="mt-2 text-lg font-semibold leading-snug">{d.q}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {d.o.map((t, k) => {
            const right = k === d.a, mine = k === pick;
            return (
              <button key={k} disabled={done} onClick={() => setPick(k)}
                className={`flex items-center gap-3 rounded-md border px-3 py-2.5 text-left text-sm font-medium transition ${!done ? 'border-slate-300 hover:border-brand hover:bg-brand/5' : right ? 'border-mint bg-mint/10' : mine ? 'border-rose2 bg-rose2/10' : 'border-slate-200 opacity-50'}`}>
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-slate-300 text-xs font-bold">{'ABCD'[k]}</span>{t}
              </button>);
          })}
        </div>
        <div className="mt-4 min-h-[110px] border-l-2 border-rose2/60 pl-3 text-sm" aria-live="polite">
          {!done ? <p className="text-slate-500">Tap an answer. Your teacher’s pen marks it, then the full working appears.</p> : (
            <>
              <p className="pen flex items-center gap-2 text-xl font-bold text-rose2">
                <svg className="tick h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{good ? <path d="M3 13l6 6L21 5" /> : <><path d="M5 5l14 14" /><path d="M19 5L5 19" /></>}</svg>
                {good ? 'Shabash! Sahi jawab.' : `Dobara dekho. Sahi jawab ${'ABCD'[d.a]} hai.`}
              </p>
              <Solution text={d.why} />
            </>)}
        </div>
      </div>
    </div>
  );
}

function LiveQuiz() {
  const [set, setSet] = useState(() => pick3()), [i, setI] = useState(0), [pick, setPick] = useState(null);
  const DEMO = set, d = DEMO[i];
  const fresh = () => { setSet(pick3()); setI(0); setPick(null); };
  return (
    <div className="rise rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_30px_60px_-25px_rgba(11,20,55,.45)] md:p-6">
      <div className="mb-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="Sample questions">
        {DEMO.map((x, k) => (
          <button key={k} role="tab" aria-selected={i === k} onClick={() => { setI(k); setPick(null); }}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${i === k ? 'bg-ink text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{x.tag.split(' · ').slice(0, 2).join(' ')}</button>))}
        <button onClick={fresh} className="ml-auto flex items-center gap-1 rounded-full border border-brand/30 px-3 py-1 text-xs font-semibold text-brand hover:bg-brand/5"><Icon name="refresh" className="h-3.5 w-3.5" />New questions</button>
      </div>
      <p className="text-xs text-slate-500">{d.tag}</p>
      <p className="mt-2 text-lg font-semibold leading-snug">{d.q}</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {d.o.map((t, k) => {
          const done = pick !== null, right = k === d.a, mine = k === pick;
          return (
            <button key={k} disabled={done} onClick={() => setPick(k)}
              className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition ${!done ? 'border-slate-300 hover:border-brand hover:bg-brand/5' : right ? 'border-mint bg-mint/10' : mine ? 'border-rose2 bg-rose2/10' : 'border-slate-200 opacity-60'}`}>
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-xs font-bold">{'ABCD'[k]}</span>{t}
              {done && right && <Icon name="check" className="ml-auto h-4 w-4 text-mint" />}{done && mine && !right && <Icon name="x" className="ml-auto h-4 w-4 text-rose2" />}
            </button>);
        })}
      </div>
      <div className="mt-4 min-h-[76px] rounded-lg bg-slate-50 p-3 text-sm" aria-live="polite">
        {pick === null ? <p className="text-slate-500">Tap an answer. You get the step-by-step solution right after.</p>
          : <><p className="font-semibold">{pick === d.a ? 'Correct.' : `Not quite. The answer is ${'ABCD'[d.a]}.`}</p><Solution text={d.why} /></>}
      </div>
    </div>
  );
}

const NAV = [['About us', '/about'], ['Features', '#features'], ['Students', '#students'], ['Colleges', '#colleges'], ['Papers', '/library?kind=paper'], ['Books', '/library?kind=book'], ['Plans', '/pricing'], ['FAQ', '#faq'], ['Contact', '#contact']];
const LOGINS = [
  ['grad', 'Student', 'Sign in with the email your school registered.', '/login'],
  ['usercheck', 'Teacher or staff', 'Attendance, marks, homework and notices.', '/login?as=staff'],
  ['school', 'School or college', 'Register your college or sign in as admin.', '/login?as=institution'],
  ['spark', 'Self learner', 'Practise on your own. Free to start.', '/login?mode=register&as=learner'],
];
const STUDENT = [['spark', 'Daily streaks and points', 'Answer the question of the day, keep your streak alive and collect badges.'], ['chart', 'Leaderboards', 'Compete with your school, city and state every week.'], ['list', 'Weak-area report', 'See exactly which chapters need work after every test.'], ['book', 'Revision flashcards', 'Your mistakes turn into flashcards for quick revision.'], ['clock', 'Progress graph', 'Watch your scores climb test after test.'], ['book', 'Exact class-level questions', 'Free and Paid tests both match your class, chapter by chapter.']];
const COLLEGE = [['users', 'Admissions and records', 'Full student, parent and staff records with a printable admission slip.'], ['calendar', 'Attendance with photo', 'Staff submit the class photo, the principal sees it live.'], ['file', 'Marks, report cards, certificates', 'Marksheets, grades, bonafide, character and transfer certificates.'], ['rupee', 'Fees and Razorpay', 'Collect fees online, see defaulters, send weekly parent summaries.'], ['calendar', 'Timetable and meetings', 'Class timetable and parent-teacher meeting slots.'], ['inbox', 'Library, transport, inventory', 'Books, bus routes, vehicles and school assets in one list.'], ['usercheck', 'Staff leave and payslips', 'Leave requests with approval, and monthly payslips.'], ['bell', 'Test alerts', 'Announce a test and every student gets a popup and an email.']];
const FEATURES = [['chat', 'Chat and video meetings', 'Students, staff and the college admin talk one-to-one, in groups and on video.'], ['shield', 'Verified colleges only', 'Every new college is approved by our team before it goes live.'], ['mega', 'Popups and email', 'Test announcements and notices reach everyone at once.'], ['spark', 'AI assistant', 'Ask anything about the website, in Hindi or English, any time.'], ['rupee', 'Free and Paid plans', 'Start free. Go Paid for AI written questions and priority support.'], ['phone', 'Works on any phone', 'Fast on basic phones and slow internet. English and Hindi menu.']];
const FAQ = [
  ['Can a student create an account for any school?', 'No. Only the school or college adds a student and gives a Student ID. Students who want to practise alone can join as a Self learner.'],
  ['How does a student sign in?', 'With the email the school registered for the student, then a 6-digit OTP sent to that same email. There is no password.'],
  ['How does a new college join?', 'The college registers from Sign in, Create an account. Our team verifies it, and the college can log in after approval.'],
  ['What is the difference between Free and Paid?', 'Free gives tests written by AI. Paid gives questions and answers written by  AI, faster and sharper, with priority support. Plans start monthly and go up to 5 years.'],
  ['Are the questions really at my class level?', 'Yes. Questions are created for the exact class, subject and chapter you pick, in both Free and Paid.'],
  ['Who can read the chats?', 'Chats are private from the college. Only the platform admin can open chat history, for safety.'],
  ['How do fees reach the school?', 'Each school connects its own Razorpay account, so fee payments go straight to the school.'],
];
const Counter = ({ n, label, suffix = '+' }) => <div className="text-center"><p className="font-display text-4xl font-extrabold text-white md:text-5xl">{n > 0 ? `${n.toLocaleString('en-IN')}${suffix}` : 'New'}</p><p className="mt-1 text-sm text-white/70">{label}</p></div>;

function Contact() {
  const [f, setF] = useState({ role: 'School or college' }), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await api('/public/contact', 'POST', f); setDone(true); } catch (x) { setErr(x.message); } setBusy(false); };
  if (done) return <div className="card text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-mint/15 text-mint"><Icon name="check" /></span><h3 className="mt-3 text-xl font-bold">Thank you</h3><p className="mt-1 text-slate-600">We will call you on {f.phone} soon.</p></div>;
  return (
    <form onSubmit={send} className="card space-y-3 !p-6 shadow-xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block"><span className="label">Your name</span><input className="input" onChange={set('name')} required maxLength={80} autoComplete="name" /></label>
        <label className="block"><span className="label">Phone</span><input className="input" type="tel" inputMode="tel" placeholder="10 digits" onChange={set('phone')} required maxLength={13} autoComplete="tel" /></label>
        <label className="block"><span className="label">Email (optional)</span><input className="input" type="email" onChange={set('email')} autoComplete="email" /></label>
        <label className="block"><span className="label">School or college</span><input className="input" onChange={set('org')} maxLength={120} /></label>
      </div>
      <label className="block"><span className="label">What do you need?</span><textarea className="input" rows={3} maxLength={600} placeholder="For example: demo for 800 students, Classes 1 to 12" onChange={set('message')} /></label>
      <Notice kind="err">{err}</Notice>
      <button className="btn w-full !py-3" disabled={busy}>{busy ? 'Sending…' : 'Book my free demo'}</button>
    </form>
  );
}

export default function Landing() {
  const [open, setOpen] = useState(false), [st, setSt] = useState({}), [pl, setPl] = useState([]), user = getUser();
  useEffect(() => { api('/public/stats').then(setSt).catch(() => {}); api('/billing/plans').then((d) => setPl((d.plans || []).filter((p) => p.enabled && p.price > 0))).catch(() => {}); }, []);
  const m1 = pl.find((p) => p.months === 1), cheapest = pl.length ? Math.min(...pl.map((p) => Math.round(p.price / p.months))) : 0;
  useEffect(() => { if (location.hash) setTimeout(() => document.querySelector(location.hash)?.scrollIntoView(), 50); }, []);
  const close = () => setOpen(false);
  const Item = ({ l, h, cls }) => (h.startsWith('/') ? <Link to={h} onClick={close} className={cls}>{l}</Link> : <a href={h} onClick={close} className={cls}>{l}</a>);
  return (
    <div className="text-ink">
      <div className="hidden bg-ink px-5 py-2 text-xs text-white/80 md:block"><div className="mx-auto flex max-w-6xl justify-between"><span>One platform for students, staff and colleges</span><span className="flex gap-5"><Link to="/schools" className="hover:text-white">Find a school</Link><Link to="/enquiry" className="hover:text-white">Admission enquiry</Link><a href="#contact" className="hover:text-white">Book a demo</a></span></div></div>
      <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3" aria-label="Main">
          <Link to="/" onClick={close}><Logo /></Link>
          <ul className="hidden items-center gap-4 text-sm font-semibold text-slate-700 lg:flex xl:gap-6">
            <li><LoginsMenu /></li>
            {NAV.map(([l, h]) => <li key={h}><Item l={l} h={h} cls="hover:text-brand" /></li>)}</ul>
          <div className="flex items-center gap-2">{user ? <Link to="/" className="btn hidden sm:inline-flex">My dashboard</Link> : <><Link to="/login" className="btn-ghost hidden sm:inline-flex">Sign in</Link><Link to="/login?mode=register&as=learner" className="btn hidden sm:inline-flex">Start free</Link></>}
            <button aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-2 hover:bg-slate-100 lg:hidden"><Icon name={open ? 'x' : 'menu'} /></button></div>
        </nav>
        {open && <div className="border-t border-line bg-white px-5 py-3 lg:hidden"><p className="px-3 pb-1 text-xs font-bold uppercase tracking-wider text-brand">Logins</p><ul className="mb-2 grid grid-cols-2 gap-2 text-sm font-semibold">{LOGINS.map(([ic, t, d, to]) => <li key={t}><Link to={to} onClick={close} className="block rounded-lg border border-line px-3 py-2.5 hover:bg-slate-50">{t}</Link></li>)}</ul><ul className="space-y-1 text-sm font-semibold">{[...NAV, ['Find a school', '/schools']].map(([l, h]) => <li key={h}><Item l={l} h={h} cls="block rounded-lg px-3 py-2.5 hover:bg-slate-100" /></li>)}</ul><div className="mt-3 grid grid-cols-2 gap-2"><Link to="/login" className="btn-ghost" onClick={close}>Sign in</Link><Link to="/login?mode=register&as=learner" className="btn" onClick={close}>Start free</Link></div></div>}
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-ink via-[#14246b] to-[#3b2fd0] text-white">
        <div className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full bg-mint/25 blur-3xl" /><div className="pointer-events-none absolute -right-20 -top-20 h-[28rem] w-[28rem] rounded-full bg-mark/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-24">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold backdrop-blur"><Icon name="spark" className="h-3.5 w-3.5 text-mark" />Students · Staff · Colleges, connected</p>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.03] md:text-6xl">Where learning and your college <span className="text-mark">come together</span>.</h1>
            <p className="mt-6 max-w-xl text-lg text-white/80">Smart practice for students. Simple tools for teachers. Complete management for colleges. Chat, meet, test and manage, all on one website.</p>
            <div className="mt-9 flex flex-wrap gap-3"><Link to="/login?mode=register&as=learner" className="btn !bg-mark !px-7 !py-3.5 text-base !text-ink hover:!bg-yellow-300">Start free practice<Icon name="arrow" className="h-4 w-4" /></Link><Link to="/login?as=institution" className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/30 bg-white/10 px-7 py-3.5 text-base font-semibold backdrop-blur hover:bg-white/20">Register your college</Link></div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-white/80">{['Safe OTP login on email', 'English and Hindi', 'Works on any phone'].map((t) => <li key={t} className="flex items-center gap-1.5"><Icon name="check" className="h-4 w-4 text-mark" />{t}</li>)}</ul>
          </div>
          <div className="relative text-ink"><LiveQuiz /></div>
        </div>
      </section>

      <section aria-label="Papers and books" className="bg-paper"><div className="mx-auto max-w-6xl px-5 py-8"><LibraryButtons /></div></section>
      <section aria-label="Numbers" className="bg-gradient-to-r from-brand to-violet-600"><div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-5 py-10 md:grid-cols-4"><Counter n={st.chapters || 0} label="Chapters covered" /><Counter n={st.questions || 0} label="Questions in the bank" /><Counter n={st.tests || 0} label="Practice tests taken" /><Counter n={st.schools || 0} label="Schools and colleges" suffix="" /></div></section>

      <section className="bg-white py-16" aria-label="How it works"><div className="mx-auto max-w-6xl px-5"><p className="text-sm font-bold uppercase tracking-wider text-brand">How it works</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">Start a test in under a minute</h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">{[['1', 'Pick your class', 'Choose class, subject and chapter, or just type “class 10 maths 20 questions”.'], ['2', 'Take the test', 'Fresh questions at your exact class level. You never see the same one twice.'], ['3', 'Learn from solutions', 'Every answer comes with a step-by-step solution written like a notebook.']].map(([n, t, d]) => <li key={n} className="relative rounded-2xl border border-line bg-paper p-6"><span className="absolute -top-4 left-6 grid h-9 w-9 place-items-center rounded-full bg-brand font-display text-lg font-extrabold text-white shadow-lg">{n}</span><h3 className="mt-3 text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></li>)}</ol></div></section>

      <section className="mx-auto max-w-6xl px-5 py-20" id="login"><div className="max-w-2xl"><p className="text-sm font-bold uppercase tracking-wider text-brand">Sign in</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">Pick your login</h2></div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{LOGINS.map(([ic, t, d, to]) => <Link key={t} to={to} className="group card relative overflow-hidden transition hover:-translate-y-1 hover:border-brand hover:shadow-xl"><span className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-ink to-brand text-white"><Icon name={ic} /></span><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p><p className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand">Continue<Icon name="arrow" className="h-4 w-4 transition group-hover:translate-x-1" /></p></Link>)}</div>
        <p className="mt-5 text-sm text-slate-600">Parent? Log in with the email registered with the school, or <Link to="/enquiry" className="font-semibold text-brand underline">send an admission enquiry</Link> or <Link to="/schools" className="font-semibold text-brand underline">find a school</Link>.</p></section>

      <section className="bg-white py-20" id="features"><div className="mx-auto max-w-6xl px-5"><div className="max-w-2xl"><p className="text-sm font-bold uppercase tracking-wider text-brand">Everything connected</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">One platform. Everyone on it.</h2></div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{FEATURES.map(([ic, t, d]) => <article key={t} className="rounded-2xl border border-line bg-paper p-6 transition hover:-translate-y-0.5 hover:border-brand/40 hover:bg-white hover:shadow-lg"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand"><Icon name={ic} /></span><h3 className="mt-4 font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></article>)}</div></div></section>

      <section className="mx-auto max-w-6xl px-5 py-20" id="students"><p className="text-sm font-bold uppercase tracking-wider text-brand">For students</p><h2 className="mt-2 max-w-2xl text-3xl font-bold md:text-4xl">Practice that keeps you coming back</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{STUDENT.map(([ic, t, d]) => <div key={t} className="flex gap-4 rounded-2xl border border-line bg-white p-5"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-mark text-ink"><Icon name={ic} /></span><div><h3 className="font-bold">{t}</h3><p className="mt-1 text-sm text-slate-600">{d}</p></div></div>)}</div>
        <Link to="/login?mode=register&as=learner" className="btn mt-8 !px-6 !py-3">Start practising<Icon name="arrow" className="h-4 w-4" /></Link></section>

      <section className="bg-ink py-20 text-white" id="colleges"><div className="mx-auto max-w-6xl px-5"><p className="text-sm font-bold uppercase tracking-wider text-mark">For schools and colleges</p><h2 className="mt-2 max-w-2xl text-3xl font-bold md:text-4xl">Run the whole college from one screen</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{COLLEGE.map(([ic, t, d]) => <div key={t} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur"><span className="grid h-10 w-10 place-items-center rounded-lg bg-white/10 text-mark"><Icon name={ic} className="h-5 w-5" /></span><h3 className="mt-3 font-bold">{t}</h3><p className="mt-1 text-sm text-white/70">{d}</p></div>)}</div>
        <div className="mt-8 flex flex-wrap gap-3"><Link to="/login?as=institution" className="btn !bg-mark !px-6 !py-3 !text-ink">Register your college</Link><a href="#contact" className="rounded-lg border border-white/30 px-6 py-3 text-sm font-semibold hover:bg-white/10">Book a free demo</a></div></div></section>

      <section className="mx-auto max-w-6xl px-5 py-20"><div className="grid items-center gap-10 rounded-3xl bg-gradient-to-br from-brand to-violet-700 p-8 text-white md:p-14 lg:grid-cols-2"><div><p className="text-sm font-bold uppercase tracking-wider text-mark">Our vision</p><h2 className="mt-2 text-3xl font-bold md:text-4xl">Students, staff and colleges, in one place.</h2><p className="mt-4 text-white/85">We want every student to learn with the best tools and every college to run smoothly, with everyone connected on a single platform.</p><Link to="/about" className="mt-6 inline-flex rounded-lg bg-white px-6 py-3 text-sm font-bold text-brand hover:bg-slate-100">Read about us</Link></div>
        <div className="grid grid-cols-2 gap-3 text-ink">{[['Free', 'to start, forever'], ['Paid', 'AI questions'], ['Hindi + English', 'menu and help'], ['5 years', 'longest plan']].map(([a, b]) => <div key={a} className="rounded-2xl bg-white p-5"><p className="font-display text-2xl font-extrabold text-brand">{a}</p><p className="text-sm text-slate-600">{b}</p></div>)}</div></div></section>

      <section className="border-y border-line bg-white py-16 text-center"><div className="mx-auto max-w-2xl px-5"><h2 className="text-3xl font-bold md:text-4xl">Free to start. Upgrade when you are ready.</h2><p className="mt-3 text-slate-600">{m1 ? `Paid plans start at ${'₹' + m1.price.toLocaleString('en-IN')} a month` + (cheapest < m1.price ? `, and drop to ₹${cheapest.toLocaleString('en-IN')} a month on longer plans.` : '.') : 'Paid plans from monthly to 5 years.'} Premium AI writes fresh questions for you.</p><Link to="/pricing" className="btn mt-6 !px-7 !py-3">See free and paid plans</Link></div></section>

      <section className="mx-auto max-w-3xl px-5 py-20" id="faq"><h2 className="text-center text-3xl font-bold md:text-4xl">Questions, answered</h2><div className="mt-8 space-y-3">{FAQ.map(([q, a]) => <details key={q} className="group rounded-xl border border-line bg-white px-5 py-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold">{q}<Icon name="chev" className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" /></summary><p className="mt-3 text-sm text-slate-600">{a}</p></details>)}</div></section>

      <section className="bg-gradient-to-br from-ink to-[#1b2a6b] py-20 text-white" id="contact"><div className="mx-auto grid max-w-6xl items-center gap-10 px-5 lg:grid-cols-2"><div><h2 className="text-3xl font-bold md:text-4xl">Want this for your college?</h2><p className="mt-3 max-w-md text-white/75">Leave your number. We will show you everything on a call and help you set up.</p><ul className="mt-6 space-y-2 text-sm text-white/85">{['Free demo, no card needed', 'Your data stays with your college', 'Set up in a day'].map((t) => <li key={t} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-mark" />{t}</li>)}</ul></div><div className="text-ink"><Contact /></div></div></section>

      <footer className="bg-[#070d27] px-5 py-12 text-sm text-white/70"><div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div><Logo dark /><p className="mt-3 max-w-xs">Students, staff and colleges, connected in one place.</p><p className="mt-2 text-white/50">innovateyourtest.com</p></div>
        <div><p className="font-semibold text-white">Company</p><ul className="mt-3 space-y-2"><li><Link to="/about" className="hover:text-white">About us</Link></li><li><Link to="/pricing" className="hover:text-white">Plans</Link></li><li><a href="#contact" className="hover:text-white">Contact</a></li></ul></div>
        <div><p className="font-semibold text-white">Sign in</p><ul className="mt-3 space-y-2"><li><Link to="/login" className="hover:text-white">Student</Link></li><li><Link to="/login?as=staff" className="hover:text-white">Staff</Link></li><li><Link to="/login?as=institution" className="hover:text-white">School or college</Link></li><li><Link to="/login?mode=register&as=learner" className="hover:text-white">Self learner</Link></li></ul></div>
        <div><p className="font-semibold text-white">Parents</p><ul className="mt-3 space-y-2"><li><Link to="/schools" className="hover:text-white">Find a school</Link></li><li><Link to="/enquiry" className="hover:text-white">Admission enquiry</Link></li></ul></div></div>
        <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6 text-white/50">© {new Date().getFullYear()} InnovateYourTest. All rights reserved.</p></footer>
    </div>
  );
}
