import LibraryButtons from '../components/LibraryButtons.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getUser } from '../api.js';
import { Icon, PageHeader, Stat, inr, dt, Ring } from '../ui.jsx';

export default function Home() {
  const u = getUser(), college = u.institutionType === 'college';
  const [d, setD] = useState({});
  useEffect(() => {
    const get = (k, p) => api(p).then((v) => setD((x) => ({ ...x, [k]: v }))).catch(() => {});
    get('me', '/students/me'); get('fees', '/erp/fees/ledger'); get('att', '/erp/attendance/me'); get('sheet', '/erp/marksheet/me'); get('tests', '/tests/mine'); get('notices', '/campus/notices'); get('hw', '/campus/homework'); if (college) get('perf', '/erp/performance/me');
  }, []);
  const due = (d.fees || []).filter((i) => i.status !== 'paid').reduce((t, i) => t + i.amount, 0);
  const avg = d.tests?.length ? Math.round(d.tests.reduce((t, a) => t + a.score, 0) / d.tests.length) : null;
  const hour = new Date().getHours(), hi = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return (
    <div className="space-y-8">
      <PageHeader title={`${hi}, ${u.name.split(' ')[0]}`} sub={`${u.programme || ''}${u.institution ? ` at ${u.institution}` : ''}`}>
        <Link to="/practice" className="btn"><Icon name="book" className="h-4 w-4" />Start practice test</Link>
      </PageHeader>
      {d.me && d.me.completeness < 100 && <Link to="/profile" className="flex items-center justify-between gap-3 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm font-semibold hover:bg-brand/10"><span>Your profile is {d.me.completeness}% complete. Add the rest of your details.</span><span className="text-brand underline">Complete profile</span></Link>}
      <LibraryButtons />
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">{[['/progress', 'spark', 'My progress'], ['/practice', 'book', 'Practice'], ['/timetable', 'calendar', 'Timetable'], ['/homework', 'clip', 'Homework'], ['/chat', 'inbox', 'Chat'], ['/fees', 'rupee', 'Fees']].map(([to, ic, l]) => <Link key={to} to={to} className="card flex flex-col items-center gap-2 !p-4 text-center text-sm font-semibold transition hover:-translate-y-0.5 hover:border-brand hover:shadow-md"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand/10 text-brand"><Icon name={ic} /></span>{l}</Link>)}</section>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Fees due" value={inr(due)} tone={due ? 'rose' : 'mint'} hint={due ? 'Pay from the Fees page' : 'All paid'} />
        <Stat label="Attendance" value={d.att ? `${d.att.percent}%` : '–'} tone={d.att && d.att.percent < 75 ? 'rose' : 'mint'} hint={d.att?.total ? `${d.att.present} of ${d.att.total} days` : 'Not marked yet'} />
        <Stat label="Overall marks" value={d.sheet?.max ? `${d.sheet.percent}%` : '–'} hint={d.sheet?.rank ? `Class rank ${d.sheet.rank} of ${d.sheet.classSize}` : 'No marks published'} />
        <Stat label="Practice average" value={avg === null ? '–' : `${avg}%`} tone="brand" hint={`${d.tests?.length || 0} tests taken`} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between"><h2 className="font-bold">Latest marks</h2><Link to="/marksheet" className="text-sm font-semibold text-brand">Full marksheet</Link></div>
          {!d.sheet?.subjects?.length ? <p className="mt-4 text-sm text-slate-500">Marks will appear here after your school publishes them.</p> : (
            <ul className="mt-3 space-y-3">{d.sheet.subjects.map((s) => (
              <li key={s.subject}><div className="flex justify-between text-sm"><span className="font-medium">{s.subject}</span><span>{s.percent}% <b className="ml-1">{s.grade}</b></span></div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full ${s.percent < 40 ? 'bg-rose2' : s.percent < 70 ? 'bg-amber-400' : 'bg-mint'}`} style={{ width: `${s.percent}%` }} /></div></li>))}</ul>)}
        </section>
        <section className="card">
          <div className="flex items-center justify-between"><h2 className="font-bold">Recent practice</h2><Link to="/practice" className="text-sm font-semibold text-brand">New test</Link></div>
          {!d.tests?.length ? <p className="mt-4 text-sm text-slate-500">You have not taken a practice test yet. Pick a chapter and try 10 questions.</p> : (
            <ul className="mt-3 divide-y divide-line">{d.tests.slice(0, 5).map((a) => (
              <li key={a._id} className="flex items-center justify-between py-2.5 text-sm"><span><b>{a.skill}</b><span className="block text-xs text-slate-500">{a.level}{a.chapter ? `, ${a.chapter}` : ''}</span></span><span className={`font-bold ${a.score >= 70 ? 'text-mint' : a.score < 40 ? 'text-rose2' : ''}`}>{a.score}%</span></li>))}</ul>)}
        </section>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <div className="flex items-center justify-between"><h2 className="font-bold">Homework</h2><Link to="/homework" className="text-sm font-semibold text-brand">All homework</Link></div>
          {!d.hw?.length ? <p className="mt-4 text-sm text-slate-500">No homework right now.</p> : (
            <ul className="mt-3 divide-y divide-line">{d.hw.slice(0, 4).map((h) => (
              <li key={h._id} className="py-2.5 text-sm"><b>{h.subject || 'Homework'}</b>: {h.title}{h.dueDate && <span className="block text-xs text-slate-500">Due {dt(h.dueDate)}</span>}</li>))}</ul>)}
        </section>
        <section className="card">
          <div className="flex items-center justify-between"><h2 className="font-bold">From your school</h2><Link to="/notices" className="text-sm font-semibold text-brand">Notice board</Link></div>
          {!d.notices?.length ? <p className="mt-4 text-sm text-slate-500">No notices yet.</p> : (
            <ul className="mt-3 divide-y divide-line">{d.notices.slice(0, 4).map((n) => (
              <li key={n._id} className="py-2.5 text-sm"><span className="mr-2 rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand">{n.category}</span><b>{n.title}</b></li>))}</ul>)}
        </section>
      </div>
      {college && d.perf && <div className="grid gap-3 sm:grid-cols-3"><Stat label="Current CGPA" value={d.perf.cgpa} tone="brand" /><Stat label="Credits earned" value={d.perf.earned} /><Stat label="Credits pending" value={d.perf.pending} /></div>}
    </div>
  );
}
