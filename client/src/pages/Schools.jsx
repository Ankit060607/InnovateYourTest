import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Icon, Logo } from '../ui.jsx';

// Public directory: parents find a school that is on InnovateYourTest
export default function Schools() {
  const [q, setQ] = useState(''), [list, setList] = useState(null);
  useEffect(() => { const t = setTimeout(() => api(`/institutions/search?q=${encodeURIComponent(q)}&claimed=true`).then(setList).catch(() => setList([])), 250); return () => clearTimeout(t); }, [q]);
  return (
    <div className="min-h-screen bg-paper">
      <header className="mesh border-b border-line"><div className="mx-auto max-w-4xl px-5 pb-10 pt-6">
        <Link to="/"><Logo /></Link>
        <h1 className="mt-8 text-3xl font-bold md:text-5xl">Find your school</h1><p className="mt-2 max-w-xl text-slate-600">See notices, news, events and admissions for schools and colleges on InnovateYourTest.</p>
        <label className="relative mt-6 block max-w-xl"><span className="sr-only">Search school</span><Icon name="search" className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-400" /><input className="input !py-3 !pl-12 text-base shadow-sm" placeholder="Type the school or college name" value={q} onChange={(e) => setQ(e.target.value)} autoFocus /></label>
      </div></header>
      <main className="mx-auto max-w-4xl px-5 py-8">
        <ul className="grid gap-3 sm:grid-cols-2">
          {(list || []).map((s) => (
            <li key={s._id}><Link to={`/school/${s._id}`} className="group card flex items-center gap-4 transition hover:border-brand hover:shadow-lg">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ink text-white"><Icon name="school" /></span>
              <span className="min-w-0 flex-1"><b className="block truncate">{s.name}</b><span className="flex items-center gap-1 text-sm text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" />{[s.district, s.state].filter(Boolean).join(', ') || 'India'}</span></span>
              <Icon name="arrow" className="h-4 w-4 text-brand transition group-hover:translate-x-1" /></Link></li>))}
        </ul>
        {list && !list.length && <p className="py-12 text-center text-slate-500">No registered school matches. Ask your school to sign up on InnovateYourTest.</p>}
        <p className="mt-8 text-center text-sm text-slate-600">Is your school missing? <Link to="/login?as=institution&mode=register" className="font-semibold text-brand underline">Register your school</Link></p>
      </main>
    </div>
  );
}
