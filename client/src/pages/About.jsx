import { Link } from 'react-router-dom';
import LoginsMenu from '../components/LoginsMenu.jsx';
import { Icon, Logo } from '../ui.jsx';
import { getUser } from '../api.js';

const VALUES = [['users', 'Everyone together', 'Students, teachers, principals and parents work in one place instead of five different apps and WhatsApp groups.'], ['shield', 'Trust and privacy', 'Colleges are verified before they go live. Students are created only by their school. Chats and records stay protected.'], ['spark', 'Learning that works', 'Practice at the exact level of each class, with step-by-step solutions, streaks and reports that show what to fix.'], ['phone', 'Made for India', 'Works on a basic phone, in English and Hindi, with OTP login on WhatsApp, SMS or email and payments through UPI.'], ['book', 'Free to start', 'Practice questions, sample papers and NCERT book links are free for every self learner. Paid plans add Premium AI questions for those who want the sharpest practice.'], ['grad', 'Colleges and students together', 'When a college takes the Paid plan, every one of its students and teachers gets it at no extra cost.']];
export default function About() {
  const u = getUser();
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-line bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3"><Link to="/"><Logo /></Link><div className="flex items-center gap-2"><LoginsMenu align="right" /><Link to="/" className="btn-ghost">Home</Link>{u ? <Link to="/" className="btn">My dashboard</Link> : <Link to="/login" className="btn">Sign in</Link>}</div></div></header>
      <section className="relative overflow-hidden bg-gradient-to-br from-ink via-[#1b2a6b] to-brand text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-mint/30 blur-3xl" />
        <div className="relative mx-auto max-w-4xl px-5 py-24 text-center"><p className="text-sm font-bold uppercase tracking-widest text-mark">About us</p>
          <h1 className="mt-3 text-4xl font-extrabold leading-tight md:text-6xl">One place for every student, teacher and college.</h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-white/80">InnovateYourTest is an Indian education technology company. We give every learner Olympiad-style practice at the exact level of their class, and give every school and college one simple system to run admissions, attendance, marks, fees and communication.</p></div>
      </section>
      <section className="mx-auto max-w-5xl px-5 py-16"><div className="grid gap-8 md:grid-cols-2">
        <div className="card !p-8"><p className="text-sm font-bold uppercase text-brand">Our vision</p><p className="mt-3 text-xl font-semibold leading-snug">A country where every student, from a small town to a big city, learns with the same quality tools as the best schools, and every college runs smoothly from one screen.</p></div>
        <div className="card !p-8"><p className="text-sm font-bold uppercase text-mint">Our mission</p><p className="mt-3 text-xl font-semibold leading-snug">Bring students, staff and colleges together: practice and analysis for students, simple tools for teachers, and complete management for institutions, all in one website.</p></div></div></section>
      <section className="mx-auto max-w-5xl px-5 py-16"><h2 className="text-3xl font-bold">Our story</h2>
        <div className="mt-4 space-y-4 text-lg leading-relaxed text-slate-700"><p>Most students in India practise from whatever book or paper is nearby, and most colleges run on registers, spreadsheets and chat groups. Good tools exist, but they are expensive, hard to set up and rarely built for a small-town classroom.</p><p>We started InnovateYourTest to change that. Our question bank grows with AI, but every question is written to the syllabus of the student's own class, so a Class 6 student never meets a Class 10 problem and a Class 12 student is never given something too easy. Colleges add their students once, and attendance, marks, fees and notices follow from there.</p><p>If something does not work for your school or college, write to us and we will help.</p></div></section>
      <section className="bg-white py-16"><div className="mx-auto max-w-5xl px-5"><h2 className="text-center text-3xl font-bold">What we believe</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">{VALUES.map(([ic, t, d]) => <article key={t} className="rounded-2xl border border-line bg-paper p-6"><span className="grid h-11 w-11 place-items-center rounded-xl bg-brand/10 text-brand"><Icon name={ic} /></span><h3 className="mt-4 text-lg font-bold">{t}</h3><p className="mt-1 text-slate-600">{d}</p></article>)}</div></div></section>
      <section className="mx-auto max-w-5xl px-5 py-16"><h2 className="text-3xl font-bold">How we connect everyone</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">{[['Students', 'Daily practice, streaks, weak-area reports, marks, attendance, fees, homework and chat with classmates and teachers.'], ['Staff', 'Attendance, marks, homework, notices, timetable, leave and meetings with parents, with permissions set by the college.'], ['Colleges', 'Admissions, fees, reports, certificates, library, transport and a public page, with every record in one place.']].map(([t, d]) => <div key={t} className="rounded-2xl bg-ink p-6 text-white"><h3 className="text-xl font-bold text-mark">{t}</h3><p className="mt-2 text-white/80">{d}</p></div>)}</div>
        <div className="mt-10 flex flex-wrap gap-3"><Link to="/login?mode=register&as=institution" className="btn !px-6 !py-3">Register your college</Link><Link to="/pricing" className="btn-ghost !px-6 !py-3">See plans</Link><Link to="/#contact" className="btn-ghost !px-6 !py-3">Talk to us</Link></div></section>
      <footer className="bg-[#070d27] px-5 py-8 text-center text-sm text-white/60">© {new Date().getFullYear()} InnovateYourTest · innovateyourtest.com</footer>
    </div>
  );
}
