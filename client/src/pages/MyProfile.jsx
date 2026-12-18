import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Icon, PageHeader, Loading, Msg, useMsg, Ring } from '../ui.jsx';
import { PhotoPicker, ProfileSections } from '../components/StudentForm.jsx';

// The student's own page. Everything can be filled or changed here except the locked details at the top.
export default function MyProfile() {
  const [p, setP] = useState(null), [fields, setFields] = useState(null), [prof, setProf] = useState({}), [photo, setPhoto] = useState(''), [busy, setBusy] = useState(false), [m, msg] = useMsg();
  useEffect(() => {
    api('/students/me').then((d) => { setP(d); setProf(d.profile || {}); setPhoto(d.photo || ''); }).catch(msg.err);
    api('/students/fields').then((d) => setFields(d.sections)).catch(msg.err);
  }, []);
  if (!p || !fields) return <Loading />;
  const save = async () => { setBusy(true); msg.clear(); try { const d = await api('/students/me', 'PATCH', { profile: prof, photo }); setP(d); msg.ok('Your profile is saved.'); } catch (x) { msg.err(x); } setBusy(false); };
  const lock = [['Name', p.name], ['Roll number', p.rollNo || '–'], ['Mobile', String(p.whatsapp).slice(-10)], ['Email', p.email], ['Student ID', p.studentId], ['Class', `${p.className || ''}${p.section ? `-${p.section}` : ''}`], ['School', p.institution]];
  return (
    <div className="space-y-6">
      <PageHeader title="My profile" sub="Keep your details complete and up to date. Your school sees them." />
      <Msg m={m} />
      <section className="card flex flex-wrap items-center gap-6">
        <Ring value={p.completeness} label="complete" size={110} />
        <div className="min-w-[220px] flex-1"><PhotoPicker value={photo} onChange={setPhoto} onError={msg.err} /></div>
      </section>
      <section className="card">
        <h2 className="flex items-center gap-2 font-bold"><Icon name="lock" className="h-4 w-4 text-brand" />Locked details</h2>
        <p className="mt-1 text-sm text-slate-600">These can be changed only by your school office. If something is wrong, ask them.</p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{lock.map(([k, v]) => <div key={k} className="rounded-lg bg-slate-50 p-3"><dt className="text-xs text-slate-500">{k}</dt><dd className="mt-0.5 break-words font-semibold">{v}</dd></div>)}</dl>
      </section>
      <ProfileSections sections={fields} profile={prof} staff={false} onChange={(k, v) => setProf({ ...prof, [k]: v })} />
      <div className="sticky bottom-3 flex justify-end"><button className="btn !px-6 !py-3 shadow-lg" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save my profile'}</button></div>
    </div>
  );
}
