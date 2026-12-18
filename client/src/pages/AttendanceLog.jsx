import { useEffect, useState } from 'react';
import { api, getUser, withQ } from '../api.js';
import { Icon, PageHeader, Table, Select, Modal, Loading, Notice, useInstPick, tm, dt } from '../ui.jsx';

// What staff submitted with the camera. Refreshes by itself every 30 seconds.
// Shown to the school/college admin, to staff the admin allowed to see it, and to the platform admin (all schools or one).
export default function AttendanceLog() {
  const pick = useInstPick(), [tab, setTab] = useState('class'), [rows, setRows] = useState(null), [classes, setClasses] = useState([]), [cid, setCid] = useState(''), [date, setDate] = useState(''), [view, setView] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const load = () => {
    const qs = new URLSearchParams({ ...(cid && { classId: cid }), ...(date && { date }) }).toString();
    api(withQ(`/staff/${tab === 'class' ? 'attendance-log' : 'checkins'}${qs ? '?' + qs : ''}`, pick.q)).then((d) => { setRows(d); setErr(''); }).catch((e) => setErr(e.message));
  };
  useEffect(() => { if (getUser().role !== 'superadmin') api('/erp/classes').then(setClasses).catch(() => {}); }, []);
  useEffect(() => { setRows(null); load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [tab, cid, date, pick.id]);   // eslint-disable-line
  const open = async (r) => {
    setBusy(true); setView(null);
    try { setView(tab === 'class' ? { kind: 'class', ...(await api(withQ(`/staff/attendance-log/${r._id}`, pick.q))) } : { kind: 'checkin', ...r, ...(await api(withQ(`/staff/checkins/${r._id}/photo`, pick.q))) }); } catch (e) { setErr(e.message); }
    setBusy(false);
  };
  const src = (s) => <span key="s" className={`rounded-full px-2 py-0.5 text-xs font-bold ${s === 'upload' ? 'bg-amber-100 text-amber2' : 'bg-mint/15 text-mint'}`}>{s === 'upload' ? 'Phone upload' : 'Live camera'}</span>;
  const head = tab === 'class' ? ['Date', ...(pick.sa ? ['School'] : []), 'Class', 'Submitted by', 'At', 'Present', 'Absent', 'Photo', ''] : ['Date', ...(pick.sa ? ['School'] : []), 'Staff', 'Checked in at', 'Photo', ''];
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance reports" sub="Attendance sent by staff with the camera photo, and staff check-ins. New ones appear here by themselves.">
        <button className="btn-ghost" onClick={load}><Icon name="refresh" className="h-4 w-4" />Refresh</button>
      </PageHeader>
      {pick.el}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex gap-1 rounded-xl bg-slate-200/70 p-1" role="tablist">{[['class', 'Class attendance'], ['checkin', 'Staff check-ins']].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-semibold ${tab === k ? 'bg-white shadow-sm' : 'text-slate-600'}`}>{l}</button>)}</div>
        {tab === 'class' && !pick.sa && <Select value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="All classes" />}
        <input type="date" className="input !w-auto" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
        {date && <button className="text-sm text-brand underline" onClick={() => setDate('')}>Clear date</button>}
      </div>
      <Notice kind="err">{err}</Notice>
      {!rows ? <Loading /> : <Table head={head} empty="Nothing submitted yet." rows={rows.map((r) => tab === 'class'
        ? [dt(r.date), ...(pick.sa ? [r.institution] : []), <b key="c">{r.className}</b>, r.submittedByName, tm(r.submittedAt), <b key="p" className="text-mint">{r.present}</b>, <b key="a" className="text-rose2">{r.absent}</b>, src(r.photoSource), <button key="v" className="btn-ghost !py-1" onClick={() => open(r)}>View photo</button>]
        : [dt(r.date), ...(pick.sa ? [r.institution] : []), <b key="n">{r.staffName}</b>, tm(r.at), src(r.photoSource), <button key="v" className="btn-ghost !py-1" onClick={() => open(r)}>View photo</button>])} />}
      {busy && <Loading />}
      {view && (
        <Modal title={view.kind === 'class' ? `${view.className} · ${dt(view.date)}` : `${view.staffName} · ${tm(view.at)}`} onClose={() => setView(null)} wide>
          <div className="grid gap-4 md:grid-cols-[1.2fr_1fr]">
            <img src={view.photo} alt="Photo taken at submission" className="w-full rounded-xl border border-line" />
            {view.kind === 'class' && (
              <div className="min-w-0"><p className="text-sm text-slate-600">Sent by <b>{view.submittedByName}</b> at {tm(view.submittedAt)}{view.revisions > 1 ? ` · sent ${view.revisions} times, this is the latest` : ''}</p>
                <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-line"><table className="w-full text-sm"><tbody className="divide-y divide-line">{view.rows.map((s, i) => <tr key={i}><td className="px-3 py-1.5">{s.rollNo ? `${s.rollNo}. ` : ''}{s.name}</td><td className={`px-3 py-1.5 text-right text-xs font-bold ${s.present ? 'text-mint' : 'text-rose2'}`}>{s.present ? 'Present' : 'Absent'}</td></tr>)}</tbody></table></div></div>)}
          </div>
        </Modal>)}
    </div>
  );
}
