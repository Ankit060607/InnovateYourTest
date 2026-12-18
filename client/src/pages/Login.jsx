import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import { Icon, Select, Field, Notice, Logo, useCurriculum } from '../ui.jsx';

const STATES = ['Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

// Search-as-you-type dropdown (lakhs of schools cannot sit in one <select>)
export function Picker({ claimed, allowOther, onPick }) {
  const [q, setQ] = useState(''), [list, setList] = useState([]), [sel, setSel] = useState(null), [open, setOpen] = useState(false);
  const box = useRef();
  useEffect(() => {
    const t = setTimeout(() => api(`/institutions/search?q=${encodeURIComponent(q)}&claimed=${claimed}`).then(setList).catch(() => setList([])), 250);
    return () => clearTimeout(t);
  }, [q, claimed]);
  useEffect(() => { const h = (e) => !box.current?.contains(e.target) && setOpen(false); document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h); }, []);
  const pick = (i, label) => { setSel(label); setOpen(false); onPick(i); };
  return (
    <div className="relative" ref={box}>
      <input className="input" placeholder={claimed ? 'Search your school or college' : 'Type 2+ letters of your school or college'} autoComplete="off"
        value={sel ?? q} onFocus={() => { setOpen(true); setSel(null); }} onChange={(e) => { setQ(e.target.value); setSel(null); setOpen(true); onPick(undefined); }} />
      {open && (
        <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-line bg-white text-sm shadow-xl">
          {list.map((i) => (
            <li key={i._id}><button type="button" className="block w-full px-3 py-2 text-left hover:bg-slate-100" onClick={() => pick(i, i.name)}>
              <span className="font-medium">{i.name}</span> <span className="text-slate-500">{[i.district, i.state].filter(Boolean).join(', ')}</span></button></li>))}
          {!list.length && <li className="px-3 py-2 text-slate-500">{claimed ? 'No registered school found. Ask your school to sign up first.' : q.length < 2 ? 'Start typing…' : 'No match in the list.'}</li>}
          {allowOther && <li><button type="button" className="block w-full border-t border-line px-3 py-2 text-left font-semibold text-brand hover:bg-slate-100" onClick={() => pick(null, 'Other (not in list)')}>My school or college is not listed</button></li>}
        </ul>)}
    </div>
  );
}

const ROLES = [['staff', 'Staff'], ['institution', 'School/College'], ['learner', 'Self learner']];
const SIDE = ['Everyone signs in with their email: students, staff, schools and self learners.', 'OTP on your email. No password to forget. A correct OTP also verifies your email.', 'Your school creates your account, so your marks and fees are always yours.'];

export default function Login() {
  const [sp] = useSearchParams(), cur = useCurriculum();
  const [mode, setMode] = useState(sp.get('mode') === 'register' ? 'register' : 'login'), [step, setStep] = useState('id');
    const [f, setF] = useState({ role: ['institution', 'staff', 'learner'].includes(sp.get('as')) ? sp.get('as') : 'staff', otherType: 'school' });
  const [lg, setLg] = useState({ email: '' });
  const [inst, setInst] = useState(undefined);
  const [pending, setPending] = useState(false), [code, setCode] = useState(''), [info, setInfo] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(0);
  const set = (k) => (e) => setF({ ...f, [k]: e?.target ? e.target.value : e });
  const who2 = () => ({ email: lg.email.trim().toLowerCase() });

  useEffect(() => { if (wait > 0) { const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); } }, [wait]);

  const run = (fn) => async (e) => { e?.preventDefault(); setErr(''); setBusy(true); try { await fn(); } catch (x) { setErr(x.message); } setBusy(false); };
  const requestOtp = async () => {
    const d = await api('/auth/otp/request', 'POST', who2());
    setInfo(`We sent a 6-digit OTP to your ${d.hint}.`); setStep('otp'); setWait(30);
  };
  const register = run(async () => {
    const d = await api('/auth/register', 'POST', { ...f, institutionId: inst?._id });
    if (d.pending) return setPending(true);
    setLg({ ...lg, email: f.email }); setMode('login');
    const o = await api('/auth/otp/request', 'POST', { email: f.email });
    setInfo(`We sent a 6-digit OTP to your ${o.hint}.`); setStep('otp'); setWait(30);
  });
  const verify = run(async () => {
    const d = await api('/auth/otp/verify', 'POST', { ...who2(), code });
    localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); location.href = '/';
  });
  const levelOpts = cur ? [...cur.school.map((l) => ({ value: l, label: l })), ...cur.college.map((l) => ({ value: l, label: l }))] : [];

  return (
    <div className="grid min-h-screen lg:grid-cols-[.9fr_1.1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand/40 blur-3xl" /><div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-mint/30 blur-3xl" />
        <Link to="/" className="relative"><Logo dark /></Link>
        <div className="relative">
          <h2 className="text-4xl font-extrabold leading-tight">Practice, marks and fees. One safe login.</h2>
          <ul className="mt-6 space-y-3 text-white/80">{SIDE.map((t) => <li key={t} className="flex gap-3"><Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-mark" />{t}</li>)}</ul>
        </div>
        <p className="relative text-sm text-white/50">New student? Ask your school office to add your email at admission.</p>
      </aside>

      <main className="flex items-center justify-center bg-paper px-5 py-10">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-6 block lg:hidden"><Logo /></Link>
          {sp.get('verified') === '1' && <div className="mb-4"><Notice kind="ok">Your email is verified. You can sign in now.</Notice></div>}
          {sp.get('verified') === '0' && <div className="mb-4"><Notice kind="err">This verification link has expired. Sign in and ask for a new one.</Notice></div>}

          {pending ? (
            <div className="space-y-4">
              <span className="grid h-14 w-14 place-items-center rounded-full bg-amber-100 text-amber2"><Icon name="clock" className="h-7 w-7" /></span>
              <h1 className="text-3xl font-bold">Request sent</h1>
              {f.role === 'institution' ? <p className="text-slate-600">Your registration was sent to the <b>platform administration</b> for verification. You can log in only after they approve it. Until then login will show “Approval pending”.</p> : <p className="text-slate-600">Your staff account was created. <b>{inst?.name}</b> must approve it first. You can sign in after the admin approves you, so please check again later.</p>}
              <button className="btn-ghost" onClick={() => { setPending(false); setMode('login'); }}>Back to sign in</button>
            </div>
          ) : step === 'otp' ? (
            <form onSubmit={verify} className="space-y-4">
              <div><h1 className="text-3xl font-bold">Enter your OTP</h1><p className="mt-1 text-sm text-slate-600" role="status">{info}</p></div>
              <input className="input !py-3 text-center text-2xl font-bold tracking-[.5em]" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="······" autoFocus
                value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} required aria-label="6-digit OTP" />
              <Notice kind="err">{err}</Notice>
              <button className="btn w-full !py-3" disabled={busy || code.length !== 6}>{busy ? 'Checking…' : 'Verify and sign in'}</button>
              <div className="flex justify-between text-sm">
                <button type="button" className="text-slate-600 underline" onClick={() => { setStep('id'); setCode(''); setErr(''); }}>Go back</button>
                <button type="button" className="font-medium text-brand underline disabled:text-slate-400 disabled:no-underline" disabled={wait > 0} onClick={run(requestOtp)}>{wait > 0 ? `Resend in ${wait}s` : 'Send OTP again'}</button>
              </div>
            </form>
          ) : mode === 'login' ? (
            <form onSubmit={run(requestOtp)} className="space-y-4">
              <div><h1 className="text-3xl font-bold">Welcome back</h1><p className="mt-1 text-sm text-slate-600">Sign in with a one-time password.</p></div>
              <Field label="Email"><input className="input" type="email" autoComplete="email" placeholder="you@example.com" value={lg.email} onChange={(e) => setLg({ ...lg, email: e.target.value })} required autoFocus /></Field>
              <p className="text-xs text-slate-500">Students, staff, schools and self learners all sign in with email. The OTP is sent to this email and opening it also verifies your email. Students: use the email your school entered at admission.</p>
              <Notice kind="err">{err}</Notice>
              <button className="btn w-full !py-3" disabled={busy}>{busy ? 'Sending…' : 'Send OTP'}</button>
              <p className="text-center text-sm text-slate-600">Staff, school or self learner and new here? <button type="button" className="font-semibold text-brand underline" onClick={() => { setMode('register'); setErr(''); }}>Create an account</button></p>
            </form>
          ) : (
            <form onSubmit={register} className="space-y-4">
              <div><h1 className="text-3xl font-bold">Create your account</h1><p className="mt-1 text-sm text-slate-600">It takes about a minute.</p></div>
              <Notice><b>Student of a school or college?</b> You cannot create your own account. Your school adds you at admission with your email. <button type="button" className="font-semibold text-brand underline" onClick={() => { setMode('login'); }}>Sign in with your email</button></Notice>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-200/70 p-1" role="tablist" aria-label="I am a">
                {ROLES.map(([v, l]) => (
                  <button key={v} type="button" role="tab" aria-selected={f.role === v} onClick={() => { setF({ ...f, role: v }); setInst(undefined); }}
                    className={`rounded-lg px-2 py-2 text-sm font-semibold transition ${f.role === v ? 'bg-white shadow-sm' : 'text-slate-600 hover:text-ink'}`}>{l}</button>))}
              </div>
              {f.role === 'learner' && <Notice>A self learner practises on their own. This account is not linked to any school or college.</Notice>}
              <Field label={f.role === 'institution' ? 'Principal or contact person' : 'Full name'}><input className="input" autoComplete="name" onChange={set('name')} required /></Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Email"><input className="input" type="email" autoComplete="email" onChange={set('email')} required /></Field>
                <Field label="WhatsApp number"><input className="input" inputMode="tel" placeholder="10 digits" maxLength={13} onChange={set('whatsapp')} required /></Field>
              </div>
              {f.role === 'learner' ? <Select label="Your class or course" value={f.level} onChange={set('level')} options={levelOpts} placeholder="Select class or course" />
                : <Field label={f.role === 'institution' ? 'School or college' : 'Your school or college'}><Picker key={f.role} claimed={f.role !== 'institution'} allowOther={f.role === 'institution'} onPick={setInst} /></Field>}
              {f.role === 'staff' && inst?._id && <Field label="Your role (for example Maths teacher)"><input className="input" maxLength={60} onChange={set('designation')} /></Field>}
              {f.role === 'staff' && <Notice>Your school or college admin has to approve your account before you can sign in.</Notice>}
              {f.role === 'institution' && inst === null && (
                <div className="space-y-3 rounded-xl border border-line bg-white p-3">
                  <Field label="Name of school or college"><input className="input" onChange={set('otherName')} required /></Field>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Select label="Type" value={f.otherType} onChange={set('otherType')} options={[{ value: 'school', label: 'School' }, { value: 'college', label: 'College' }, { value: 'other', label: 'Other' }]} placeholder="Type" />
                    <Select label="State" value={f.otherState} onChange={set('otherState')} options={STATES} />
                    <Field label="City"><input className="input" onChange={set('otherCity')} required /></Field>
                  </div>
                </div>)}
              <Notice kind="err">{err}</Notice>
              <button className="btn w-full !py-3" disabled={busy || (f.role !== 'learner' && (f.role === 'institution' ? inst === undefined : !inst?._id)) || (f.role === 'learner' && !f.level)}>{busy ? 'Creating…' : f.role === 'staff' ? 'Send request for approval' : 'Create account and get OTP'}</button>
              <p className="text-center text-sm text-slate-600">Already registered? <button type="button" className="font-semibold text-brand underline" onClick={() => { setMode('login'); setErr(''); }}>Sign in</button></p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
