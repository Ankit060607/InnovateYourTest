import { useEffect, useState } from 'react';
import { api } from '../api.js';
const GR = ['O', 'A+', 'A', 'B+', 'B', 'C+', 'C', 'D', 'F'];

export default function Grades() {
  const [classes, setClasses] = useState([]), [cid, setCid] = useState(''), [courses, setCourses] = useState([]), [sts, setSts] = useState([]);
  const [cr, setCr] = useState(''), [f, setF] = useState({ session: 'ODD' }), [course, setCourse] = useState(''), [g, setG] = useState({}), [msg, setMsg] = useState('');
  const go = (fn) => async (e) => { e?.preventDefault(); if (window.__saving) return; window.__saving = true; setMsg(''); try { setMsg(await fn()); } catch (x) { setMsg(x.message); } finally { window.__saving = false; } };
  const loadCourses = () => api(`/erp/courses?classId=${cid}`).then(setCourses);
  useEffect(() => { api('/erp/classes').then(setClasses); }, []);
  useEffect(() => { setCourse(''); if (cid) { loadCourses(); api(`/erp/students?classId=${cid}`).then(setSts); setCr(classes.find((c) => c._id === cid)?.totalCredits || ''); } }, [cid]);
  useEffect(() => { setG({}); if (course) api(`/erp/grades/${course}`).then((l) => setG(Object.fromEntries(l.map((x) => [x.student, x.grade])))); }, [course]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Courses and grades</h2>
      <select className="input max-w-xs" value={cid} onChange={(e) => setCid(e.target.value)}><option value="">Select class</option>{classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      {cid && (<>
        <form onSubmit={go(async () => { await api(`/erp/classes/${cid}`, 'PATCH', { totalCredits: cr }); return 'Credits saved'; })} className="flex items-end gap-3">
          <label className="text-sm font-medium">Credits needed to graduate<input className="input mt-1" type="number" value={cr} onChange={(e) => setCr(e.target.value)} /></label><button className="btn">Save</button></form>
        <form onSubmit={go(async () => { await api('/erp/courses', 'POST', { ...f, classId: cid }); loadCourses(); return 'Course added'; })} className="grid gap-2 card p-4 md:grid-cols-4">
          <h3 className="font-medium md:col-span-4">Add a course</h3>
          <input className="input" placeholder="Code (CSF101)" onChange={set('code')} required /><input className="input md:col-span-2" placeholder="Course title" onChange={set('title')} required />
          <input className="input" placeholder="Bucket (ES, CM, LL…)" onChange={set('bucket')} />
          <input className="input" type="number" placeholder="Credits" onChange={set('credits')} required /><input className="input" type="number" placeholder="Semester" onChange={set('semester')} />
          <input className="input" type="number" placeholder="Year (2026)" onChange={set('year')} /><select className="input" value={f.session} onChange={set('session')}><option>ODD</option><option>EVEN</option><option>SUMMER</option></select>
          <button className="btn md:col-span-4">Add course</button></form>
        <section className="card p-4">
          <h3 className="mb-2 font-medium">Enter grades</h3>
          <select className="input mb-3 max-w-md" value={course} onChange={(e) => setCourse(e.target.value)}><option value="">Select course</option>{courses.map((c) => <option key={c._id} value={c._id}>{c.code} · {c.title} · Sem {c.semester}</option>)}</select>
          {course && (<><ul className="space-y-1 text-sm">{sts.map((s) => <li key={s._id} className="flex items-center justify-between"><span>{s.name}</span>
            <select className="input w-24" value={g[s._id] || ''} onChange={(e) => setG({ ...g, [s._id]: e.target.value })}><option value="">–</option>{GR.map((x) => <option key={x}>{x}</option>)}</select></li>)}</ul>
            <button className="btn mt-3" onClick={go(async () => { const d = await api('/erp/grades', 'POST', { courseId: course, rows: sts.map((s) => ({ studentId: s._id, grade: g[s._id] })) }); return `Grades saved for ${d.saved} students`; })}>Publish grades</button></>)}
        </section></>)}
    </div>
  );
}
