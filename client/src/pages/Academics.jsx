import { useEffect, useState } from 'react';
import { api, getUser } from '../api.js';
import { Icon, PageHeader, Select, Msg, useMsg, Ring, Loading, Notice, dt } from '../ui.jsx';
import CameraCapture from '../components/Camera.jsx';

function Student() {
  const [a, setA] = useState(null);
  useEffect(() => { api('/erp/attendance/me').then(setA); }, []);
  if (!a) return <Loading />;
  return (
    <div>
      <PageHeader title="Attendance" sub="Days your school has marked for your class." />
      {a.percent < 75 && a.total > 0 && <div className="mb-5"><Notice kind="err">Your attendance is below 75%. Most schools need 75% to sit exams.</Notice></div>}
      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <div className="card grid place-items-center"><Ring value={a.percent} label={`${a.present} of ${a.total} days`} size={150} /></div>
        <div className="card"><h2 className="mb-3 font-bold">Last 60 days</h2>
          {!a.days.length ? <p className="text-sm text-slate-500">No attendance has been marked yet.</p> : <div className="flex flex-wrap gap-1.5">{a.days.map((d) => (
            <span key={d.date} title={`${dt(d.date)}: ${d.present ? 'Present' : 'Absent'}`} className={`grid h-9 w-14 place-items-center rounded-md text-xs font-semibold ${d.present ? 'bg-mint/15 text-mint' : 'bg-rose2/15 text-rose2'}`}>{d.date.slice(8)}/{d.date.slice(5, 7)}</span>))}</div>}
          <p className="mt-3 text-xs text-slate-500">Green is present, red is absent.</p></div>
      </div>
    </div>
  );
}

function School() {
  const [cam, setCam] = useState(false), [classes, setClasses] = useState(null), [cid, setCid] = useState(''), [sts, setSts] = useState([]), [date, setDate] = useState(new Date().toISOString().slice(0, 10)), [absent, setAbsent] = useState({}), [m, msg] = useMsg();
  useEffect(() => { api('/erp/classes').then(setClasses); }, []);
  useEffect(() => { setAbsent({}); setSts([]); if (cid) api(`/erp/students?classId=${cid}`).then(setSts); }, [cid]);
  if (!classes) return <Loading />;
  const n = Object.values(absent).filter(Boolean).length, staff = getUser().role === 'staff', cname = classes.find((c) => c._id === cid)?.name || '';
  // Sends the attendance. Staff must send a camera photo with it (the camera opens when they press Submit).
  const send = async (photo, photoSource) => { const d = await api('/erp/attendance', 'POST', { classId: cid, date, absent: Object.keys(absent).filter((k) => absent[k]), ...(photo ? { photo, photoSource } : {}) }); msg.ok(`Attendance submitted. ${d.marked - n} present, ${n} absent.${photo ? ' Your admin can see it now.' : ''}`); };
  const save = async () => { try { await send(); } catch (e) { msg.err(e); } };
  return (
    <div className="space-y-5">
      <PageHeader title={staff ? 'Mark attendance' : 'Attendance'} sub={staff ? 'Everyone starts as present. Tap the students who are absent, then press Submit. The camera opens so you can take the class photo, and your school admin receives the attendance with the photo.' : 'Everyone starts as present. Tap the students who are absent.'} />
      <div className="card grid gap-4 sm:grid-cols-2"><Select label="Class" value={cid} onChange={setCid} options={classes.map((c) => ({ value: c._id, label: c.name }))} placeholder="Select class" />
        <label className="block"><span className="label">Date</span><input type="date" className="input" value={date} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} /></label></div>
      <Msg m={m} />
      {cid && !sts.length && <Notice>No students in this class yet.</Notice>}
      {!!sts.length && (
        <div className="card">
          <div className="mb-3 flex items-center justify-between"><p className="text-sm text-slate-600"><b className="text-mint">{sts.length - n}</b> present, <b className="text-rose2">{n}</b> absent</p><button className="text-sm font-medium text-brand underline" onClick={() => setAbsent({})}>Mark everyone present</button></div>
          <ul className="grid gap-2 sm:grid-cols-2">{sts.map((s) => (
            <li key={s._id}><button onClick={() => setAbsent({ ...absent, [s._id]: !absent[s._id] })} aria-pressed={!!absent[s._id]}
              className={`flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left text-sm font-medium transition ${absent[s._id] ? 'border-rose2 bg-rose2/10' : 'border-line hover:bg-slate-50'}`}>{s.name}<span className={`text-xs font-bold ${absent[s._id] ? 'text-rose2' : 'text-mint'}`}>{absent[s._id] ? 'Absent' : 'Present'}</span></button></li>))}</ul>
          {staff ? <button className="btn mt-4" onClick={() => { msg.clear(); setCam(true); }}><Icon name="camera" className="h-4 w-4" />Submit attendance</button> : <button className="btn mt-4" onClick={save}>Save attendance</button>}
        </div>)}
      {cam && <CameraCapture title={`Class photo · ${cname}`} hint={`Take a photo of the class. After you take it, press Submit to send ${sts.length - n} present and ${n} absent to your school admin.`} facing="environment" stamp={`${cname} · ${date}`} submitLabel="Submit attendance"
        onSubmit={async (photo, src) => { await send(photo, src); setCam(false); }} onClose={() => setCam(false)} />}
    </div>
  );
}
export default function Academics() { return getUser().role === 'student' ? <Student /> : <School />; }
