import { useEffect, useState } from 'react';
import { api, getUser, can, withQ } from '../api.js';
import { Icon, PageHeader, Select, Field, Msg, useMsg, Loading, Table, useInstPick, dt, tm } from '../ui.jsx';

const CATS = ['Notice', 'News', 'Circular', 'Download', 'Result', 'Achievement', 'Admission', 'Vacancy'];
const TONE = { Notice: 'bg-brand/10 text-brand', News: 'bg-mint/15 text-mint', Circular: 'bg-amber-100 text-amber2', Download: 'bg-slate-100 text-slate-700', Result: 'bg-mark/40 text-ink', Achievement: 'bg-mark/40 text-ink', Admission: 'bg-brand/10 text-brand', Vacancy: 'bg-slate-100 text-slate-700' };
const today = () => new Date().toISOString().slice(0, 10);
const Tabs = ({ tabs, v, set }) => <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1 sm:w-fit" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={v === k} onClick={() => set(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${v === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>;
const Empty = ({ children }) => <div className="card text-center text-sm text-slate-500">{children}</div>;
const Del = ({ onClick }) => <button onClick={onClick} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose2/10 hover:text-rose2" aria-label="Delete"><Icon name="trash" className="h-4 w-4" /></button>;

// ---------- notices, news, downloads and events ----------
export function NoticeBoard() {
  const u = getUser(), pick = useInstPick(), post = can(u, 'notices.post'), [tab, setTab] = useState('notices'), [m, msg] = useMsg();
  const [notices, setNotices] = useState(null), [events, setEvents] = useState(null), [n, setN] = useState({ category: 'Notice' }), [e, setE] = useState({});
  const load = () => { api(withQ('/campus/notices', pick.q)).then(setNotices); api(withQ('/campus/events', pick.q)).then(setEvents); };
  useEffect(() => { setNotices(null); setEvents(null); load(); }, [pick.id]);   // eslint-disable-line
  const go = (fn) => async (ev) => { ev.preventDefault(); if (window.__saving) return; window.__saving = true; msg.clear(); try { msg.ok(await fn()); load(); } catch (x) { msg.err(x); } finally { window.__saving = false; } };
  const del = async (kind, id) => { if (confirm('Delete this?')) { await api(`/campus/${kind}/${id}`, 'DELETE').catch(msg.err); load(); } };
  const canDel = (x) => u.role === 'superadmin' || can(u, 'notices.post');
  if (!notices || !events) return <Loading />;
  const up = events.filter((x) => (x.endDate || x.date) >= today()), past = events.filter((x) => (x.endDate || x.date) < today()).reverse();
  const Ev = ({ x }) => (
    <li className="card flex gap-4 !p-4"><div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-ink text-center text-white"><div><p className="text-lg font-bold leading-none">{x.date.slice(8)}</p><p className="text-xs uppercase">{new Date(x.date).toLocaleString('en-IN', { month: 'short' })}</p></div></div>
      <div className="min-w-0 flex-1"><p className="font-semibold">{x.title}</p><p className="text-sm text-slate-600">{[x.endDate && `till ${dt(x.endDate)}`, x.place].filter(Boolean).join(' · ')}</p>{x.description && <p className="mt-1 text-sm text-slate-700">{x.description}</p>}{pick.sa && <p className="mt-1 text-xs text-slate-500">{x.institutionName}</p>}</div>
      {canDel(x) && <Del onClick={() => del('events', x._id)} />}</li>);
  return (
    <div className="space-y-5">
      <PageHeader title="Notice board" sub="Notices, news, circulars, downloads and the events calendar." />
      {pick.el}<Msg m={m} />
      <Tabs tabs={[['notices', `Notices (${notices.length})`], ['events', `Events (${events.length})`]]} v={tab} set={setTab} />
      {tab === 'notices' ? (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <ul className="space-y-3">{!notices.length && <Empty>No notices yet.</Empty>}{notices.map((x) => (
            <li key={x._id} className="card !p-4"><div className="flex items-start justify-between gap-3">
              <div className="min-w-0"><p className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${TONE[x.category] || TONE.Notice}`}>{x.category}</span>{x.pinned && <span className="text-xs font-semibold text-amber2">Pinned</span>}<b>{x.title}</b></p>
                {x.body && <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">{x.body}</p>}
                {x.link && <a href={x.link} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block text-sm font-semibold text-brand underline">Open {x.category === 'Download' ? 'download' : 'link'}</a>}
                <p className="mt-1.5 text-xs text-slate-500">{pick.sa && <>{x.institutionName} · </>}{x.postedByName} · {tm(x.createdAt)}</p></div>
              {canDel(x) && <Del onClick={() => del('notices', x._id)} />}</div></li>))}</ul>
          {post && (
            <form onSubmit={go(async () => { await api('/campus/notices', 'POST', n); setN({ category: 'Notice' }); return 'Notice published.'; })} className="card h-fit space-y-3">
              <h3 className="font-bold">Post a notice</h3>
              <Select label="Type" value={n.category} onChange={(v) => setN({ ...n, category: v })} options={CATS} placeholder="Type" />
              <Field label="Title"><input className="input" value={n.title || ''} onChange={(x) => setN({ ...n, title: x.target.value })} maxLength={120} required /></Field>
              <Field label="Details (optional)"><textarea className="input" rows={4} value={n.body || ''} onChange={(x) => setN({ ...n, body: x.target.value })} maxLength={2000} /></Field>
              <Field label="Link (optional, for a download or result)"><input className="input" type="url" placeholder="https://…" value={n.link || ''} onChange={(x) => setN({ ...n, link: x.target.value })} /></Field>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand" checked={!!n.pinned} onChange={(x) => setN({ ...n, pinned: x.target.checked })} />Pin to the top</label>
              <button className="btn">Publish</button>
            </form>)}
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            <section><h2 className="mb-2 font-bold">Coming up</h2><ul className="space-y-3">{!up.length && <Empty>No upcoming events.</Empty>}{up.map((x) => <Ev key={x._id} x={x} />)}</ul></section>
            {!!past.length && <section><h2 className="mb-2 font-bold text-slate-500">Past events</h2><ul className="space-y-3 opacity-70">{past.slice(0, 10).map((x) => <Ev key={x._id} x={x} />)}</ul></section>}
          </div>
          {post && (
            <form onSubmit={go(async () => { await api('/campus/events', 'POST', e); setE({}); return 'Event added.'; })} className="card h-fit space-y-3">
              <h3 className="font-bold">Add an event</h3>
              <Field label="Event name"><input className="input" value={e.title || ''} onChange={(x) => setE({ ...e, title: x.target.value })} maxLength={120} required /></Field>
              <div className="grid grid-cols-2 gap-3"><Field label="Starts"><input className="input" type="date" value={e.date || ''} onChange={(x) => setE({ ...e, date: x.target.value })} required /></Field><Field label="Ends (optional)"><input className="input" type="date" min={e.date} value={e.endDate || ''} onChange={(x) => setE({ ...e, endDate: x.target.value })} /></Field></div>
              <Field label="Place (optional)"><input className="input" value={e.place || ''} onChange={(x) => setE({ ...e, place: x.target.value })} maxLength={120} /></Field>
              <Field label="Details (optional)"><textarea className="input" rows={3} value={e.description || ''} onChange={(x) => setE({ ...e, description: x.target.value })} maxLength={1000} /></Field>
              <button className="btn">Add event</button>
            </form>)}
        </div>)}
    </div>
  );
}

// ---------- homework ----------
export function Homework() {
  const u = getUser(), pick = useInstPick(), post = can(u, 'homework.post'), student = u.role === 'student', [list, setList] = useState(null), [classes, setClasses] = useState([]), [f, setF] = useState({}), [cid, setCid] = useState(''), [m, msg] = useMsg();
  const load = () => api(withQ(`/campus/homework${cid ? '?classId=' + cid : ''}`, pick.q)).then(setList);
  useEffect(() => { if (!student && !pick.sa) api('/erp/classes').then(setClasses).catch(() => {}); }, []);   // eslint-disable-line
  useEffect(() => { setList(null); load(); }, [cid, pick.id]);   // eslint-disable-line
  if (!list) return <Loading />;
  const late = (x) => x.dueDate && x.dueDate < today();
  return (
    <div className="space-y-5">
      <PageHeader title="Homework" sub={student ? 'Homework your teachers have given your class.' : 'Give homework to a class. Students see it as soon as you post it.'} />
      {pick.el}<Msg m={m} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3">
          {!student && !pick.sa && <Select value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="All classes" className="max-w-xs" />}
          {!list.length && <Empty>No homework yet.</Empty>}
          <ul className="space-y-3">{list.map((x) => (
            <li key={x._id} className="card !p-4"><div className="flex items-start justify-between gap-3"><div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-bold text-brand">{x.subject || 'Homework'}</span><b>{x.title}</b></p>
              {x.details && <p className="mt-1.5 whitespace-pre-line text-sm text-slate-700">{x.details}</p>}
              <p className="mt-1.5 text-xs text-slate-500">{pick.sa && <>{x.institutionName} · </>}{x.className} · {x.postedByName}{x.dueDate && <> · <span className={late(x) ? 'text-rose2' : 'font-semibold text-ink'}>Due {dt(x.dueDate)}</span></>}</p></div>
              {(u.role === 'superadmin' || post) && <Del onClick={async () => { if (confirm('Delete this homework?')) { await api(`/campus/homework/${x._id}`, 'DELETE').catch(msg.err); load(); } }} />}</div></li>))}</ul>
        </div>
        {post && (
          <form onSubmit={async (ev) => { ev.preventDefault(); msg.clear(); try { await api('/campus/homework', 'POST', f); setF({ classId: f.classId }); msg.ok('Homework posted.'); load(); } catch (x) { msg.err(x); } }} className="card h-fit space-y-3">
            <h3 className="font-bold">Give homework</h3>
            <Select label="Class" value={f.classId} onChange={(v) => setF({ ...f, classId: v })} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Select class" />
            <Field label="Subject"><input className="input" value={f.subject || ''} onChange={(x) => setF({ ...f, subject: x.target.value })} maxLength={60} placeholder="e.g. Mathematics" /></Field>
            <Field label="Title"><input className="input" value={f.title || ''} onChange={(x) => setF({ ...f, title: x.target.value })} maxLength={120} required placeholder="e.g. Exercise 4.2, questions 1 to 6" /></Field>
            <Field label="Details (optional)"><textarea className="input" rows={3} value={f.details || ''} onChange={(x) => setF({ ...f, details: x.target.value })} maxLength={2000} /></Field>
            <Field label="Due date (optional)"><input className="input" type="date" min={today()} value={f.dueDate || ''} onChange={(x) => setF({ ...f, dueDate: x.target.value })} /></Field>
            <button className="btn" disabled={!f.classId}>Post homework</button>
          </form>)}
      </div>
    </div>
  );
}

// ---------- admission enquiries (collected from the public form at /enquiry) ----------
export function Enquiries() {
  const pick = useInstPick(), u = getUser(), edit = can(u, 'enquiries.manage'), [list, setList] = useState(null), [m, msg] = useMsg();
  const load = () => api(withQ('/campus/enquiries', pick.q)).then(setList);
  useEffect(() => { setList(null); load(); }, [pick.id]);   // eslint-disable-line
  if (!list) return <Loading />;
  const set = async (x, status) => { try { await api(`/campus/enquiries/${x._id}`, 'PATCH', { status }); load(); } catch (e) { msg.err(e); } };
  const link = `${location.origin}/enquiry`;
  return (
    <div className="space-y-5">
      <PageHeader title="Admission enquiries" sub="Parents fill the public admission form. Call them back and mark the status here." />
      {pick.el}<Msg m={m} />
      {!pick.sa && <p className="card !p-3 text-sm">Share this link with parents: <a className="font-semibold text-brand underline" href={link}>{link}</a></p>}
      <Table head={['Received', ...(pick.sa ? ['School'] : []), 'Student', 'Class', 'Parent', 'Phone', 'Message', 'Status']} empty="No enquiries yet."
        rows={list.map((x) => [dt(x.createdAt), ...(pick.sa ? [x.institutionName] : []), <b key="s">{x.studentName}</b>, x.classApplying, x.parentName, <a key="p" className="font-medium text-brand underline" href={`tel:+${x.phone}`}>{x.phone}</a>, x.message,
          edit ? <select key="t" className="input !w-auto !py-1" value={x.status} onChange={(e) => set(x, e.target.value)} aria-label="Status"><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select> : x.status])} />
    </div>
  );
}
