import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// One "Logins" tab for the top of every public page: a click lists every way to sign in.
export const LOGINS = [
  ['Student', 'Sign in with the email your school registered.', '/login'],
  ['Teacher or staff', 'Attendance, marks, homework and notices.', '/login?as=staff'],
  ['School or college', 'Register your college or sign in as admin.', '/login?as=institution'],
  ['Self learner', 'Practise on your own. Free to start.', '/login?mode=register&as=learner'],
];

export default function LoginsMenu({ onPick, align = 'left' }) {
  const [open, setOpen] = useState(false), box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const off = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('click', off); document.addEventListener('keydown', off);
    return () => { document.removeEventListener('click', off); document.removeEventListener('keydown', off); };
  }, [open]);
  const go = () => { setOpen(false); onPick?.(); };
  return (
    <div className="relative" ref={box}>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className="inline-flex items-center gap-1 rounded-lg bg-brand/10 px-3 py-1.5 text-sm font-bold text-brand hover:bg-brand/15">Logins <span aria-hidden="true" className="text-xs">▾</span></button>
      {open && (
        <div role="menu" aria-label="All logins" className={`absolute ${align === 'right' ? 'right-0' : 'left-0'} top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-white p-2 text-left shadow-2xl`}>
          {LOGINS.map(([t, d, to]) => <Link key={t} role="menuitem" to={to} onClick={go} className="block rounded-lg px-3 py-2 hover:bg-slate-50"><span className="block text-sm font-bold text-ink">{t}</span><span className="block text-xs font-normal text-slate-500">{d}</span></Link>)}
        </div>)}
    </div>
  );
}
