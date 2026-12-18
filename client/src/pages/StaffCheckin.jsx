import { useEffect, useState } from 'react';
import { api, getUser } from '../api.js';
import { Icon, PageHeader, Loading, Notice, tm } from '../ui.jsx';
import CameraCapture from '../components/Camera.jsx';

// Staff mark their own presence for the day with a selfie. The school admin and platform admin see it in Attendance reports.
export default function StaffCheckin() {
  const u = getUser(), [t, setT] = useState(null), [cam, setCam] = useState(false);
  const load = () => api('/staff/checkin/today').then(setT);
  useEffect(() => { load(); }, []);
  if (!t) return <Loading />;
  return (
    <div className="max-w-xl space-y-5">
      <PageHeader title="My check-in" sub="Check in once a day with a photo. Your school admin sees it straight away." />
      <div className="card text-center">
        <span className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${t.done ? 'bg-mint/15 text-mint' : 'bg-slate-100 text-slate-500'}`}><Icon name={t.done ? 'check' : 'camera'} className="h-8 w-8" /></span>
        <p className="mt-4 font-display text-xl font-bold">{t.done ? 'You are checked in for today' : 'You have not checked in today'}</p>
        <p className="mt-1 text-sm text-slate-600">{t.done ? `Checked in at ${tm(t.at)}` : `${u.name}, ${t.date}`}</p>
        {!t.done && <button className="btn mt-5 !px-6" onClick={() => setCam(true)}><Icon name="camera" className="h-4 w-4" />Check in with camera</button>}
      </div>
      {cam && <CameraCapture title="Check in" hint="Take a clear photo of your face. After you take it, press Submit." facing="user" stamp={`${u.name} · ${u.institution || ''}`} submitLabel="Submit check-in"
        onSubmit={async (photo, src) => { await api('/staff/checkin', 'POST', { photo, photoSource: src }); setCam(false); load(); }} onClose={() => setCam(false)} />}
      <Notice>Camera access needs an https link or localhost. If the camera is blocked, allow it in your browser and try again.</Notice>
    </div>
  );
}
