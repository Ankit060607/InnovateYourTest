import { useRef } from 'react';
import { Icon } from '../ui.jsx';

// Shrinks a photo to a small JPEG (max 320 px) so it is about 20 KB
export const compressPhoto = (file, max = 320) => new Promise((ok, no) => {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.78));
  };
  img.onerror = () => no(new Error('Could not read this photo. Use a JPG or PNG.')); img.src = url;
});

export function PhotoPicker({ value, onChange, onError, disabled }) {
  const ref = useRef();
  return (
    <div className="flex items-center gap-4">
      <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-slate-100 text-slate-400">
        {value ? <img src={value} alt="Student" className="h-full w-full object-cover" /> : <Icon name="user" className="h-8 w-8" />}
      </span>
      {!disabled && <div className="space-y-1.5">
        <input ref={ref} type="file" accept="image/*" className="sr-only" aria-label="Choose photo" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { onChange(await compressPhoto(f)); } catch (x) { onError?.(x.message); } e.target.value = ''; }} />
        <button type="button" className="btn-ghost" onClick={() => ref.current.click()}><Icon name="camera" className="h-4 w-4" />{value ? 'Change photo' : 'Add photo'}</button>
        {value && <button type="button" className="ml-2 text-sm text-rose2 underline" onClick={() => onChange('')}>Remove</button>}
        <p className="text-xs text-slate-500">Passport-style photo. Saved as a small JPEG.</p>
      </div>}
    </div>
  );
}

export function Input({ f, value, onChange, disabled }) {
  const common = { className: 'input', value: value ?? '', disabled, onChange: (e) => onChange(e.target.value), 'aria-label': f.label };
  if (f.type === 'select') return <select {...common}><option value="">Select</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>;
  if (f.type === 'textarea') return <textarea {...common} rows={2} maxLength={500} />;
  return <input {...common} type={f.type || 'text'} inputMode={f.type === 'tel' ? 'tel' : f.type === 'number' ? 'numeric' : undefined} maxLength={f.type === 'tel' ? 13 : 120} />;
}

// Every group of student details, one box per group. `staff` false hides the fields only staff may fill.
export function ProfileSections({ sections, profile, onChange, disabled, staff = true }) {
  return (
    <div className="space-y-3">
      {sections.map((s, i) => {
        const fields = s.fields.filter((f) => staff || !f.staffOnly), filled = fields.filter((f) => String(profile[f.key] ?? '').trim()).length;
        return (
          <details key={s.title} open={i === 0} className="group rounded-xl border border-line bg-white">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold">
              <span>{s.title}</span><span className="flex items-center gap-2 text-xs font-medium text-slate-500">{filled}/{fields.length} filled<Icon name="chev" className="h-4 w-4 transition group-open:rotate-180" /></span>
            </summary>
            <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
              {fields.map((f) => (
                <label key={f.key} className={`block ${f.wide ? 'sm:col-span-2' : ''}`}>
                  <span className="label">{f.label}</span>
                  <Input f={f} value={profile[f.key]} disabled={disabled} onChange={(v) => onChange(f.key, v)} />
                </label>))}
            </div>
          </details>);
      })}
    </div>
  );
}

export const Bar = ({ value }) => (
  <div className="flex items-center gap-2" title={`${value}% complete`}>
    <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200"><div className={`h-full ${value < 40 ? 'bg-rose2' : value < 80 ? 'bg-amber-400' : 'bg-mint'}`} style={{ width: `${value}%` }} /></div>
    <span className="text-xs font-semibold text-slate-600">{value}%</span>
  </div>
);
