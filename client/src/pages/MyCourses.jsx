import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Table } from '../ui.jsx';

export default function MyCourses() {
  const [list, setList] = useState([]), [q, setQ] = useState('');
  useEffect(() => { api('/erp/courses/me').then(setList); }, []);
  const rows = list.filter((c) => `${c.code} ${c.title} ${c.bucket}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between"><h2 className="text-2xl font-bold">My courses</h2>
        <input className="input w-60" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Table head={['S.No', 'Year', 'Session', 'Semester', 'Code', 'Course name', 'Bucket', 'Credits', 'Status']}
        rows={rows.map((c, i) => [i + 1, c.year, c.session, c.semester, c.code, c.title, c.bucket, c.credits, c.grade ? 'Completed' : 'Ongoing'])} empty="No courses added for your class yet." />
    </div>
  );
}
