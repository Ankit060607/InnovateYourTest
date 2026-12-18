import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, getUser } from './api.js';

const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5zM4 19a2 2 0 012-2h13',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', file: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  rupee: 'M7 5h10M7 9h10M7 5c6 0 6 8 0 8H7l7 7', users: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM21 20v-1a4 4 0 00-3-3.9M16 4.1a3.5 3.5 0 010 6.8',
  school: 'M3 10l9-6 9 6M5 10v9h14v-9M9 19v-5h6v5', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', logout: 'M9 4H5v16h4M16 8l4 4-4 4M20 12H9',
  menu: 'M4 6h16M4 12h16M4 18h16', check: 'M5 12l5 5 9-10', x: 'M6 6l12 12M18 6L6 18', print: 'M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16', calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
  grad: 'M2 9l10-5 10 5-10 5zM6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5', list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  camera: 'M4 8h3l2-3h6l2 3h3v12H4zM12 17a4 4 0 100-8 4 4 0 000 8z', bell: 'M6 16v-5a6 6 0 1112 0v5l2 2H4zM10 20a2 2 0 004 0',
  clip: 'M8 3h8v3H8zM6 5h12v16H6zM9 11h6M9 15h6', usercheck: 'M16 20v-1a4 4 0 00-4-4H7a4 4 0 00-4 4v1M9.5 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM16 11l2 2 4-4',
  inbox: 'M3 13l3-8h12l3 8v6H3zM3 13h5l1 3h6l1-3h5', refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2', plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4', arrow: 'M5 12h14M13 6l6 6-6 6', phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z', mail: 'M3 6h18v12H3zM3 7l9 6 9-6', user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1', edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 018 0v3', pin: 'M12 21s7-6 7-12a7 7 0 10-14 0c0 6 7 12 7 12zM12 11a2 2 0 100-4 2 2 0 000 4z', chev: 'M6 9l6 6 6-6', trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  chat: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  mega: 'M3 11v3h3l7 4V7L6 11zM17 9a4 5 0 010 6',
  send: 'M4 12l16-8-6 16-3-7z',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
};
export const Icon = ({ name, className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={P[name]} /></svg>
);

// Brand mark used in every header
export const Logo = ({ dark, className = '' }) => (
  <span className={`inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight ${dark ? 'text-white' : 'text-ink'} ${className}`}>
    <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand to-violet-500 text-white shadow-sm"><svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>
    <span>Innovate<span className={dark ? 'text-mark' : 'text-brand'}>YourTest</span></span>
  </span>
);

export const inr = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
export const dt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '–');

export function PageHeader({ title, sub, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-2xl font-bold md:text-3xl">{title}</h1>{sub && <p className="mt-1 max-w-2xl text-sm text-slate-600">{sub}</p>}</div>
      <div className="no-print flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function Stat({ label, value, tone = 'ink', hint }) {
  const t = { ink: 'text-ink', mint: 'text-mint', rose: 'text-rose2', brand: 'text-brand' }[tone];
  return <div className="card !p-4"><p className="text-sm text-slate-500">{label}</p><p className={`mt-1 font-display text-3xl font-bold ${t}`}>{value}</p>{hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}</div>;
}

export function Table({ head, rows, empty = 'Nothing to show yet.' }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="w-full text-sm">
        <thead className="bg-ink text-left text-white"><tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-2.5 font-semibold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((r, i) => <tr key={i} className="even:bg-slate-50/60">{r.map((c, j) => <td key={j} className="px-3 py-2.5">{c ?? '–'}</td>)}</tr>)}
          {!rows.length && <tr><td className="px-3 py-8 text-center text-slate-500" colSpan={head.length}>{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export function Select({ label, value, onChange, options, placeholder = 'Select', disabled, className = '' }) {
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
  return (
    <label className={`block ${className}`}>
      {label && <span className="label">{label}</span>}
      <select className="input" value={value ?? ''} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
        <option value="">{placeholder}</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Field({ label, children }) { return <label className="block"><span className="label">{label}</span>{children}</label>; }

export function Notice({ kind = 'info', children }) {
  if (!children) return null;
  const c = { info: 'border-brand/30 bg-brand/5 text-ink', ok: 'border-mint/40 bg-mint/10 text-ink', err: 'border-rose2/40 bg-rose2/10 text-ink' }[kind];
  return <p role={kind === 'err' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${c}`}>{children}</p>;
}

// A message that clears itself; kind is guessed from the call site
export function useMsg() {
  const [m, setM] = useState(null);
  useEffect(() => { if (m) { const t = setTimeout(() => setM(null), m.kind === 'ok' ? 5000 : 9000); return () => clearTimeout(t); } }, [m]);
  return [m, { ok: (t) => setM({ kind: 'ok', t }), err: (t) => setM({ kind: 'err', t: t?.message || t }), clear: () => setM(null) }];
}
// The message is a popup fixed to the screen, so it is seen the moment it appears, wherever the person has scrolled
export const Msg = ({ m }) => {
  if (!m) return null;
  const c = m.kind === 'ok' ? 'border-mint bg-mint text-white' : 'border-rose2 bg-rose2 text-white';
  return <div role={m.kind === 'err' ? 'alert' : 'status'} aria-live="assertive" className={`no-print fixed left-1/2 top-4 z-[90] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl border px-4 py-3 text-sm font-semibold shadow-2xl ${c}`}>{m.kind === 'ok' ? '✓ ' : '! '}{m.t}</div>;
};

export const Loading = ({ text = 'Loading…' }) => <p className="py-10 text-center text-sm text-slate-500">{text}</p>;

export function Ring({ value, size = 120, label }) {
  const r = 46, c = 2 * Math.PI * r, col = value >= 70 ? '#0e9f8e' : value >= 40 ? '#b7791f' : '#e5484d';
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 110 110" className="-rotate-90" width={size} height={size} aria-hidden="true">
        <circle cx="55" cy="55" r={r} fill="none" stroke="#e3e7f0" strokeWidth="10" />
        <circle cx="55" cy="55" r={r} fill="none" stroke={col} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><p className="font-display text-3xl font-bold leading-none">{value}%</p>{label && <p className="mt-1 text-xs text-slate-500">{label}</p>}</div></div>
    </div>
  );
}

let _cur; export const loadCurriculum = async () => (_cur ||= (await fetch('/api/tests/curriculum')).json());
export const useCurriculum = () => { const [c, setC] = useState(null); useEffect(() => { loadCurriculum().then(setC); }, []); return c; };

// A simple popup. Esc or the dark area closes it.
export function Modal({ title, onClose, children, wide }) {
  useEffect(() => { const h = (e) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', h); return () => document.removeEventListener('keydown', h); }, [onClose]);
  return (
    <div className="no-print fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl bg-white p-5 shadow-2xl`}>
        <div className="mb-3 flex items-start justify-between gap-3"><h2 className="text-lg font-bold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded-lg p-1 hover:bg-slate-100"><Icon name="x" /></button></div>
        {children}
      </div>
    </div>
  );
}

// Platform admin only: choose one school or college (or all). Everyone else is fixed to their own.
export function useInstPick() {
  const sa = getUser()?.role === 'superadmin', [sp, setSp] = useSearchParams(), [list, setList] = useState([]);
  useEffect(() => { if (sa) api('/erp/admin/institutions').then(setList).catch(() => {}); }, [sa]);
  const id = sa ? sp.get('institutionId') || '' : '';
  const el = sa ? <Select label="School or college" value={id} onChange={(v) => setSp(v ? { institutionId: v } : {})} options={list.map((i) => ({ value: i._id, label: `${i.name}${i.district ? `, ${i.district}` : ''}` }))} placeholder="All schools and colleges" className="max-w-md" /> : null;
  return { sa, id, q: id ? `institutionId=${id}` : '', el };
}
export const tm = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '–');

// Shows a solution the way a student writes it: one step per line, final answer highlighted.
// Works with new solutions (lines split by a new line) and old ones (one paragraph, split into sentences).
const LABEL = /^(given|to find|find|formula|concept|check|note|hence|therefore|answer|step\s*\d+)\s*[:.\-–]\s*/i;
export const solutionLines = (t = '') => String(t).split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9(])/).map((l) => l.trim()).filter(Boolean);
export function Solution({ text }) {
  let n = 0;
  const rows = solutionLines(text).map((l) => {
    const m = LABEL.exec(l), label = m ? m[1].replace(/\s+/g, ' ') : null, body = m ? l.slice(m[0].length) : l;
    const kind = /^answer$/i.test(label || '') ? 'ans' : /^step/i.test(label || '') || !label ? 'step' : 'info';
    if (kind === 'step') n++;
    return { kind, label: kind === 'step' ? `Step ${n}` : label[0].toUpperCase() + label.slice(1).toLowerCase(), body };
  });
  return (
    <ol className="mt-2 space-y-1.5" aria-label="Step by step solution">
      {rows.map((r, i) => (
        <li key={i} className={`flex gap-3 rounded-lg px-3 py-2 text-sm ${r.kind === 'ans' ? 'border border-mint bg-mint/10 font-semibold text-ink' : r.kind === 'info' ? 'bg-brand/5 text-ink' : 'bg-white text-slate-800 ring-1 ring-line'}`}>
          <span className={`w-14 shrink-0 text-xs font-bold uppercase tracking-wide ${r.kind === 'ans' ? 'text-mint' : r.kind === 'info' ? 'text-brand' : 'text-slate-500'}`}>{r.label}</span><span className="min-w-0 break-words">{r.body}</span>
        </li>))}
    </ol>
  );
}

// ---- Reason dialog: every edit or delete of a fee or payslip must say WHY (saved in the change log) ----
export const REASONS = {
  fee: ['Added by mistake', 'Wrong amount', 'Wrong class or student', 'Wrong due date', 'Fee waived or concession given', 'Duplicate entry', 'Late fee changed'],
  payslip: ['Wrong amount', 'Wrong month', 'Wrong staff member', 'Duplicate payslip', 'Salary revised', 'Added by mistake', 'Deduction corrected'],
};
export function ReasonDialog({ title, kind = 'fee', confirmLabel = 'Confirm', danger, onClose, onConfirm, children }) {
  const [pick, setPick] = useState(''), [other, setOther] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const reason = pick === 'Other' ? other.trim() : pick;
  const go = async () => { setBusy(true); setErr(''); try { await onConfirm(reason); } catch (e) { setErr(e.message); setBusy(false); } };
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-3">
        {children}
        <Select label="Reason (required)" value={pick} onChange={setPick} options={[...REASONS[kind], 'Other']} placeholder="Choose a reason" />
        {pick === 'Other' && <Field label="Write the reason"><input className="input" value={other} onChange={(e) => setOther(e.target.value)} maxLength={200} autoFocus /></Field>}
        <Notice kind="err">{err}</Notice>
        <p className="text-xs text-slate-500">This change and your reason are saved in the change log.</p>
        <div className="flex justify-end gap-2"><button className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className={`btn ${danger ? '!bg-rose2' : ''}`} disabled={busy || reason.length < 3} onClick={go}>{busy ? 'Please wait…' : confirmLabel}</button></div>
      </div>
    </Modal>
  );
}
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthLabel = (ym = '') => { const [y, m] = ym.split('-'); return MONTHS[Number(m) - 1] ? `${MONTHS[Number(m) - 1]} ${y}` : ym || '–'; };
