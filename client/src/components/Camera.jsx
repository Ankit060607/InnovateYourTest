import { useEffect, useRef, useState } from 'react';
import { Icon, Modal, Notice } from '../ui.jsx';

// Opens the device camera. Flow: live view -> "Take photo" -> preview -> "Submit".
// onSubmit(photoDataUrl, source) must return a promise; if it throws, the message is shown and the person can retry.
// The photo gets a date and time bar burned in, so an old picture cannot be passed off as today's.
const MAX_W = 720;

function stampAndExport(src, w, h, text) {
  const k = Math.min(1, MAX_W / w), W = Math.round(w * k), H = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.drawImage(src, 0, 0, W, H);
  const bar = Math.max(22, Math.round(W / 22)); x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(0, H - bar, W, bar);
  x.fillStyle = '#fff'; x.font = `600 ${Math.round(bar * 0.55)}px system-ui, sans-serif`; x.textBaseline = 'middle'; x.fillText(text, 8, H - bar / 2, W - 16);
  return c.toDataURL('image/jpeg', 0.7);
}

export default function CameraCapture({ title = 'Take a photo', hint, facing = 'environment', stamp = '', submitLabel = 'Submit', onSubmit, onClose }) {
  const video = useRef(), stream = useRef(), file = useRef();
  const [mode, setMode] = useState(facing), [ready, setReady] = useState(false), [blocked, setBlocked] = useState(''), [shot, setShot] = useState(null), [source, setSource] = useState('camera');
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const label = () => `${new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}${stamp ? ' · ' + stamp : ''}`;

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setReady(false); };
  const start = async (m) => {
    stop(); setBlocked('');
    if (!navigator.mediaDevices?.getUserMedia) return setBlocked('This page cannot open the camera (browsers need a secure https link). Use the button below to take the photo with your phone camera.');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: m, width: { ideal: 1280 } }, audio: false });
      stream.current = s;
      if (video.current) { video.current.srcObject = s; await video.current.play().catch(() => {}); }
    } catch (e) {
      setBlocked(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? 'The camera is blocked. Allow camera access in your browser settings and press Try again.' : 'No camera was found on this device.');
    }
  };
  useEffect(() => { if (!shot) start(mode); return stop; }, [mode, shot === null]);   // eslint-disable-line

  const take = () => {
    const v = video.current; if (!v?.videoWidth) return;
    setShot(stampAndExport(v, v.videoWidth, v.videoHeight, label())); setSource('camera'); stop();
  };
  const fromFile = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => { setShot(stampAndExport(img, img.naturalWidth, img.naturalHeight, label())); setSource('upload'); URL.revokeObjectURL(url); };
    img.onerror = () => setErr('That file is not a picture.');
    img.src = url; e.target.value = '';
  };
  const submit = async () => { setErr(''); setBusy(true); try { await onSubmit(shot, source); } catch (x) { setErr(x.message || 'Could not submit. Try again.'); } setBusy(false); };

  return (
    <Modal title={title} onClose={() => { stop(); onClose(); }}>
      {hint && <p className="mb-3 text-sm text-slate-600">{hint}</p>}
      <div className="relative overflow-hidden rounded-xl bg-black">
        {shot ? <img src={shot} alt="The photo you took" className="w-full" />
          : <video ref={video} playsInline muted autoPlay onLoadedMetadata={() => setReady(true)} className={`aspect-[4/3] w-full object-cover ${mode === 'user' ? '-scale-x-100' : ''} ${blocked ? 'hidden' : ''}`} aria-label="Live camera" />}
        {!shot && blocked && <div className="grid aspect-[4/3] place-items-center p-6 text-center text-sm text-white/80"><div><Icon name="camera" className="mx-auto mb-2 h-8 w-8" />{blocked}</div></div>}
        {!shot && !blocked && !ready && <p className="absolute inset-0 grid place-items-center text-sm text-white/70">Opening camera…</p>}
      </div>
      <input ref={file} type="file" accept="image/*" capture={mode} className="hidden" onChange={fromFile} />
      <div className="mt-3"><Notice kind="err">{err}</Notice></div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {shot ? (<>
          <button className="btn-ghost" onClick={() => { setShot(null); setErr(''); }} disabled={busy}><Icon name="refresh" className="h-4 w-4" />Retake</button>
          <button className="btn !px-6" onClick={submit} disabled={busy}><Icon name="check" className="h-4 w-4" />{busy ? 'Sending…' : submitLabel}</button>
        </>) : (<>
          <div className="flex gap-2">
            {!blocked && <button className="btn-ghost" onClick={() => setMode(mode === 'user' ? 'environment' : 'user')} title="Switch between front and back camera"><Icon name="refresh" className="h-4 w-4" />Flip</button>}
            {blocked && <button className="btn-ghost" onClick={() => start(mode)}>Try again</button>}
            {blocked && <button className="btn-ghost" onClick={() => file.current.click()}><Icon name="camera" className="h-4 w-4" />Use phone camera</button>}
          </div>
          {!blocked && <button className="btn !px-6" onClick={take} disabled={!ready} autoFocus><Icon name="camera" className="h-4 w-4" />Take photo</button>}
        </>)}
      </div>
      {source === 'upload' && shot && <p className="mt-2 text-xs text-slate-500">This photo came from the phone camera app. Your admin will see that it was not taken live.</p>}
    </Modal>
  );
}
