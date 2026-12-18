import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { Field, Notice, Logo } from '../ui.jsx';
import { Picker } from './Login.jsx';

// Public page. No login. Parents send an admission enquiry to a school that is on InnovateYourTest.
export default function Enquiry() {
  const [inst, setInst] = useState(undefined), [f, setF] = useState({}), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => { e.preventDefault(); setErr(''); setBusy(true); try { await api('/campus/enquiry', 'POST', { ...f, institutionId: inst._id }); setDone(true); } catch (x) { setErr(x.message); } setBusy(false); };
  return (
    <div className="grid-paper min-h-screen px-5 py-10">
      <div className="mx-auto max-w-lg">
        <Link to="/"><Logo /></Link>
        {done ? (
          <div className="card mt-6 text-center"><h1 className="text-2xl font-bold">Enquiry sent</h1><p className="mt-2 text-slate-600">The school office will call you on {f.phone}. Thank you.</p><Link to="/" className="btn mt-5">Back to home</Link></div>
        ) : (
          <form onSubmit={submit} className="card mt-6 space-y-4">
            <div><h1 className="text-3xl font-bold">Admission enquiry</h1><p className="mt-1 text-sm text-slate-600">Choose the school and leave your details. The school office will call you.</p></div>
            <Field label="School or college"><Picker claimed allowOther={false} onPick={setInst} /></Field>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Student name"><input className="input" onChange={set('studentName')} required maxLength={80} /></Field><Field label="Class applying for"><input className="input" placeholder="e.g. Class 6" onChange={set('classApplying')} maxLength={40} /></Field></div>
            <div className="grid gap-3 sm:grid-cols-2"><Field label="Parent name"><input className="input" onChange={set('parentName')} required maxLength={80} /></Field><Field label="Phone number"><input className="input" inputMode="tel" placeholder="10 digits" onChange={set('phone')} required maxLength={13} /></Field></div>
            <Field label="Email (optional)"><input className="input" type="email" onChange={set('email')} /></Field>
            <Field label="Message (optional)"><textarea className="input" rows={3} maxLength={500} onChange={set('message')} /></Field>
            <Notice kind="err">{err}</Notice>
            <button className="btn w-full !py-3" disabled={busy || !inst?._id}>{busy ? 'Sending…' : 'Send enquiry'}</button>
          </form>)}
      </div>
    </div>
  );
}
