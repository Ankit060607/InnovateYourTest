import { useEffect, useRef, useState } from 'react';
import { getUser } from '../api.js';
import { Icon } from '../ui.jsx';

// Read-only viewer for paid papers and books.
// The PDF is fetched with the student's login, drawn page by page on canvases (no PDF link, no text to copy),
// and every page carries the reader's name and email as a faint watermark.
// Honest limit: no website can stop a phone camera or a determined person. This blocks download, print, copy,
// right-click, the usual shortcuts, and hides the pages when the window loses focus (most screenshot tools).
const WORKER = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString();

function mark(ctx, w, h, text) {
  ctx.save(); ctx.globalAlpha = 0.13; ctx.fillStyle = '#000'; ctx.font = `bold ${Math.max(14, Math.round(w / 34))}px sans-serif`;
  ctx.translate(w / 2, h / 2); ctx.rotate(-Math.PI / 6);
  const step = Math.max(120, Math.round(w / 5));
  for (let y = -h; y < h; y += step) for (let x = -w; x < w; x += step * 3) ctx.fillText(text, x + ((y / step) % 2 ? step * 1.5 : 0), y);
  ctx.restore();
}

export default function SecureViewer({ item, onClose }) {
  const u = getUser(), box = useRef(null), [state, setState] = useState('loading'), [msg, setMsg] = useState(''), [away, setAway] = useState(false), [progress, setProgress] = useState('');
  const wm = `${u?.name || 'Student'} · ${u?.email || ''} · ${new Date().toLocaleDateString('en-IN')}`;

  useEffect(() => {
    let dead = false, doc;
    (async () => {
      try {
        const r = await fetch(`/api/library/items/${item._id}/file`, { headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }, cache: 'no-store' });
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'Could not open this file');
        const data = new Uint8Array(await r.arrayBuffer());
        const pdfjs = await import('pdfjs-dist'); pdfjs.GlobalWorkerOptions.workerSrc = WORKER;
        doc = await pdfjs.getDocument({ data, disableAutoFetch: true }).promise;
        if (dead) return;
        setState('ready');
        const width = Math.min(box.current?.clientWidth || 800, 900), dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= doc.numPages && !dead; n++) {
          setProgress(`Page ${n} of ${doc.numPages}`);
          const page = await doc.getPage(n), v0 = page.getViewport({ scale: 1 }), scale = (width / v0.width) * dpr, v = page.getViewport({ scale });
          const c = document.createElement('canvas'); c.width = v.width; c.height = v.height; c.style.width = '100%'; c.style.display = 'block'; c.style.marginBottom = '10px'; c.style.background = '#fff';
          c.oncontextmenu = (e) => e.preventDefault();
          await page.render({ canvasContext: c.getContext('2d'), viewport: v }).promise;
          mark(c.getContext('2d'), v.width, v.height, wm);
          box.current?.appendChild(c);
        }
        setProgress('');
      } catch (e) { if (!dead) { setMsg(e.message); setState('error'); } }
    })();
    return () => { dead = true; doc?.destroy?.(); };
  }, [item._id]);   // eslint-disable-line

  useEffect(() => {
    const stop = (e) => e.preventDefault();
    const key = (e) => {
      const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
      if (e.key === 'Escape') return onClose();
      if (e.key === 'PrintScreen') { setAway(true); navigator.clipboard?.writeText?.('Protected').catch(() => {}); setTimeout(() => setAway(false), 1500); e.preventDefault(); }
      if ((cmd && ['s', 'p', 'c', 'u', 'a', 'x'].includes(k)) || (cmd && e.shiftKey && ['s', 'i', 'c', 'j'].includes(k)) || e.key === 'F12') e.preventDefault();
      if (e.metaKey && e.shiftKey && ['3', '4', '5'].includes(k)) { setAway(true); setTimeout(() => setAway(false), 1500); }
    };
    const hide = () => setAway(document.hidden || !document.hasFocus()), show = () => setAway(false);
    for (const ev of ['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart']) document.addEventListener(ev, stop);
    document.addEventListener('keydown', key); document.addEventListener('keyup', key);
    document.addEventListener('visibilitychange', hide); window.addEventListener('blur', hide); window.addEventListener('focus', show);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => {
      for (const ev of ['contextmenu', 'copy', 'cut', 'dragstart', 'selectstart']) document.removeEventListener(ev, stop);
      document.removeEventListener('keydown', key); document.removeEventListener('keyup', key);
      document.removeEventListener('visibilitychange', hide); window.removeEventListener('blur', hide); window.removeEventListener('focus', show);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="secure-view fixed inset-0 z-[80] flex flex-col bg-slate-900 select-none" style={{ WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}>
      <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
        <div className="min-w-0"><p className="truncate font-semibold">{item.title}{item.year ? ` (${item.year})` : ''}</p><p className="text-xs text-white/60">Read only. Download, print and screenshots are switched off. {progress}</p></div>
        <button onClick={onClose} aria-label="Close" className="rounded-lg p-1.5 hover:bg-white/10"><Icon name="x" /></button>
      </div>
      <div className="relative min-h-0 flex-1 overflow-y-auto p-3">
        {state === 'loading' && <p className="py-20 text-center text-white/80">Opening…</p>}
        {state === 'error' && <p className="py-20 text-center font-semibold text-rose-300">{msg}</p>}
        <div ref={box} className="mx-auto max-w-[900px]" style={{ filter: away ? 'blur(30px)' : 'none', visibility: away ? 'hidden' : 'visible' }} />
        {away && <p className="absolute inset-x-0 top-1/3 text-center text-lg font-bold text-white">Protected. Come back to this window to keep reading.</p>}
      </div>
    </div>
  );
}
