import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { Icon, Logo, Notice, Loading, dt } from '../ui.jsx';

const TABS = ['All', 'Notice', 'News', 'Circular', 'Download', 'Result', 'Achievement', 'Admission', 'Vacancy'];
const TONE = { Notice: 'bg-brand/10 text-brand', News: 'bg-mint/15 text-mint', Circular: 'bg-amber-100 text-amber2', Download: 'bg-slate-200 text-slate-700', Result: 'bg-rose2/10 text-rose2', Achievement: 'bg-mark/40 text-ink', Admission: 'bg-brand/10 text-brand', Vacancy: 'bg-slate-200 text-slate-700' };

function EnquiryBox({ id }) {
  const [f, setF] = useState({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const send = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await api('/campus/enquiry', 'POST', { ...f, institutionId: id }); setDone(true); } catch (x) { setErr(x.message); } setBusy(false); };
  if (done) return <div className="card text-center"><h3 className="text-lg font-bold">Enquiry sent</h3><p className="mt-1 text-sm text-slate-600">The school office will call you on {f.phone}.</p></div>;
  return (
    <form onSubmit={send} className="card space-y-3" id="admission">
      <h3 className="text-lg font-bold">Admission enquiry</h3>
      <input className="input" placeholder="Student name" onChange={set('studentName')} required maxLength={80} aria-label="Student name" />
      <input className="input" placeholder="Class applying for" onChange={set('classApplying')} maxLength={40} aria-label="Class applying for" />
      <input className="input" placeholder="Parent name" onChange={set('parentName')} required maxLength={80} aria-label="Parent name" />
      <input className="input" type="tel" inputMode="tel" placeholder="Phone (10 digits)" onChange={set('phone')} required maxLength={13} aria-label="Phone" />
      <Notice kind="err">{err}</Notice>
      <button className="btn w-full" disabled={busy}>{busy ? 'Sending…' : 'Send enquiry'}</button>
    </form>
  );
}

// Public page of one school. No login needed.
export default function PublicSchool() {
  const { id } = useParams(), [s, setS] = useState(null), [err, setErr] = useState(''), [tab, setTab] = useState('All');
  useEffect(() => { api(`/public/school/${id}`).then(setS).catch((x) => setErr(x.message)); }, [id]);
  if (err) return <div className="grid min-h-screen place-items-center px-5"><div className="text-center"><p className="text-lg font-semibold">{err}</p><Link to="/schools" className="btn mt-4">Find a school</Link></div></div>;
  if (!s) return <Loading />;
  const list = s.notices.filter((n) => tab === 'All' || n.category === tab), have = TABS.filter((t) => t === 'All' || s.notices.some((n) => n.category === t));
  return (
    <div className="min-h-screen bg-paper">
      <header className="bg-gradient-to-br from-ink to-[#1b2a6b] text-white">
        <div className="mx-auto max-w-5xl px-5 pb-12 pt-5">
          <div className="flex items-center justify-between"><Link to="/"><Logo dark /></Link><Link to="/login" className="rounded-lg border border-white/30 px-3.5 py-2 text-sm font-semibold hover:bg-white/10">Student and staff login</Link></div>
          <div className="mt-10">
            <p className="text-sm font-semibold uppercase tracking-wider text-mark">{s.type === 'college' ? 'College' : 'School'}</p>
            <h1 className="mt-1 text-3xl font-extrabold md:text-5xl">{s.name}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-white/75"><span className="flex items-center gap-1"><Icon name="pin" className="h-4 w-4" />{[s.district, s.state].filter(Boolean).join(', ') || 'India'}</span>{s.verified && <span className="flex items-center gap-1 text-mark"><Icon name="check" className="h-4 w-4" />Verified</span>}</p>
            <div className="mt-6 flex flex-wrap gap-3"><a href="#admission" className="btn !bg-mark !text-ink hover:!bg-yellow-300">Admission enquiry</a><Link to="/login" className="btn-ghost !border-white/30 !bg-transparent !text-white hover:!bg-white/10">Pay fees and view results</Link></div>
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-5xl gap-8 px-5 py-10 lg:grid-cols-[1.6fr_1fr]">
        <section aria-label="Notices and news">
          <h2 className="text-2xl font-bold">News and notices</h2>
          <div className="mt-4 flex flex-wrap gap-2" role="tablist">{have.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ${tab === t ? 'bg-ink text-white' : 'bg-white text-slate-600 hover:bg-slate-100'}`}>{t}</button>)}</div>
          <ul className="mt-4 space-y-3">
            {list.map((n) => (
              <li key={n._id} className="card !p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs"><span className={`rounded-full px-2 py-0.5 font-bold ${TONE[n.category] || TONE.Notice}`}>{n.category}</span>{n.pinned && <span className="font-semibold text-amber2">Pinned</span>}<span className="text-slate-500">{dt(n.createdAt)}</span></div>
                <h3 className="mt-2 font-bold">{n.title}</h3>{n.body && <p className="mt-1 whitespace-pre-line text-sm text-slate-600">{n.body}</p>}
                {n.link && <a href={n.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline">Open<Icon name="arrow" className="h-4 w-4" /></a>}
              </li>))}
            {!list.length && <li className="card text-center text-sm text-slate-500">Nothing posted here yet.</li>}
          </ul>
        </section>
        <aside className="space-y-6">
          <section aria-label="Events"><h2 className="text-xl font-bold">Upcoming events</h2>
            <ul className="mt-3 space-y-3">{s.events.map((e) => <li key={e._id} className="card !p-4"><p className="text-xs font-bold text-brand">{dt(e.date)}{e.endDate && e.endDate !== e.date ? ` to ${dt(e.endDate)}` : ''}</p><h3 className="font-bold">{e.title}</h3>{e.place && <p className="text-sm text-slate-500">{e.place}</p>}{e.description && <p className="mt-1 text-sm text-slate-600">{e.description}</p>}</li>)}
              {!s.events.length && <li className="card text-center text-sm text-slate-500">No upcoming events.</li>}</ul></section>
          <EnquiryBox id={s._id} />
        </aside>
      </main>
    </div>
  );
}
