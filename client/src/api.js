export const getUser = () => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } };
export const logout = () => { localStorage.clear(); location.href = '/'; };
export async function api(path, method = 'GET', body) {
  const r = await fetch('/api' + path, {
    method,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (localStorage.getItem('token') || '') },
    body: body ? JSON.stringify(body) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && localStorage.getItem('token')) return logout();
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong'), { needPlan: !!d.needPlan, status: r.status });
  return d;
}
// School/college admin can do everything. Staff can do only what their admin switched on.
export const can = (u, p) => !!u && (u.role === 'institution' || (u.role === 'staff' && (u.permissions || []).includes(p)));
// Adds ?institutionId=… (platform admin's school filter) to an API path
export const withQ = (path, q) => (q ? path + (path.includes('?') ? '&' : '?') + q : path);

// Upload one file as raw bytes (used by the platform admin to add papers and books)
export async function upload(path, file) {
  const r = await fetch('/api' + path, { method: 'POST', headers: { 'Content-Type': file.type || 'application/pdf', Authorization: 'Bearer ' + (localStorage.getItem('token') || '') }, body: file });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) return logout();
  if (!r.ok) throw new Error(d.error || 'Upload failed');
  return d;
}
