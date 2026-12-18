import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, NavLink, useLocation } from 'react-router-dom';
import { api, getUser, logout, can } from './api.js';
import { Icon, Logo } from './ui.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Practice from './pages/Practice.jsx';
import Marksheet from './pages/Marksheet.jsx';
import Marks from './pages/Marks.jsx';
import ClassMarksheets from './pages/ClassMarksheets.jsx';
import Academics from './pages/Academics.jsx';
import Fees from './pages/Fees.jsx';
import MyCourses from './pages/MyCourses.jsx';
import Performance from './pages/Performance.jsx';
import GradeSheet from './pages/GradeSheet.jsx';
import InstHome from './pages/InstHome.jsx';
import Grades from './pages/Grades.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Staff from './pages/Staff.jsx';
import AttendanceLog from './pages/AttendanceLog.jsx';
import StaffCheckin from './pages/StaffCheckin.jsx';
import Enquiry from './pages/Enquiry.jsx';
import Students from './pages/Students.jsx';
import MyProfile from './pages/MyProfile.jsx';
import Schools from './pages/Schools.jsx';
import PublicSchool from './pages/PublicSchool.jsx';
import Leads from './pages/Leads.jsx';
import { NoticeBoard, Homework, Enquiries } from './pages/Campus.jsx';
import Chat from './pages/Chat.jsx';
import ChatAudit from './pages/ChatAudit.jsx';
import AnnounceTest from './pages/AnnounceTest.jsx';
import Pricing from './pages/Pricing.jsx';
import MyPlan from './pages/MyPlan.jsx';
import PlanBar from './components/PlanBar.jsx';
import { usePlan, timeLeft } from './components/usePlan.js';
import AdminBilling from './pages/AdminBilling.jsx';
import AdminApprovals from './pages/AdminApprovals.jsx';
import AiAssistant from './components/AiAssistant.jsx';
import PaperBooks from './pages/Library.jsx';
import AutoPaper from './pages/AutoPaper.jsx';
import AdminLibrary from './pages/AdminLibrary.jsx';
import About from './pages/About.jsx';
import Growth from './pages/Growth.jsx';
import { Library, Transport, Assets, Ptm, Leave, Payslips, Timetable, Certificates, Reports } from './pages/Modules.jsx';
import { tr, getLang, setLang } from './i18n.js';
import Notifier from './components/Notifier.jsx';
import { AdminOverview, AdminInstitutions, AdminPeople, AdminTests } from './pages/Admin.jsx';

// path, label, icon, component
const NAV = (u) => {
  if (u.role === 'superadmin') return [['/', 'Overview', 'home', AdminOverview], ['/approvals', 'Approvals', 'usercheck', AdminApprovals], ['/chat', 'Chat and meetings', 'inbox', Chat], ['/chat-audit', 'Chat vault', 'lock', ChatAudit], ['/billing', 'Plans and payments', 'rupee', AdminBilling], ['/lib-admin', 'Papers and books', 'file', AdminLibrary], ['/institutions', 'Schools and colleges', 'school', AdminInstitutions], ['/people', 'Students and learners', 'users', AdminPeople],
    ['/staff', 'Staff', 'usercheck', Staff], ['/attendance-log', 'Attendance reports', 'camera', AttendanceLog], ['/notices', 'Notice board', 'bell', NoticeBoard], ['/homework', 'Homework', 'clip', Homework], ['/enquiries', 'Admission enquiries', 'inbox', Enquiries], ['/leads', 'Demo requests', 'phone', Leads],
    ['/tests', 'Practice tests', 'chart', AdminTests]];
  if (u.role === 'institution') return [['/', 'Classes and fees', 'home', InstHome], ['/chat', 'Chat and meetings', 'inbox', Chat], ['/announce', 'Announce test', 'bell', AnnounceTest], ['/my-plan', 'My plan', 'clock', MyPlan], ['/upgrade', 'Paid plan', 'rupee', Pricing], ['/students', 'Students', 'users', Students], ['/staff', 'Staff', 'usercheck', Staff], ['/timetable', 'Timetable', 'calendar', Timetable], ['/certificates', 'Certificates', 'file', Certificates], ['/reports', 'Reports', 'chart', Reports], ['/library', 'Library', 'book', Library], ['/transport', 'Transport', 'inbox', Transport], ['/assets', 'Inventory and assets', 'list', Assets], ['/ptm', 'Meetings with teachers', 'users', Ptm], ['/leave', 'Leave', 'clip', Leave], ['/payslips', 'Payslips', 'rupee', Payslips], ['/marks', 'Enter marks', 'upload', Marks], ['/marksheets', 'Marksheets', 'file', ClassMarksheets], ['/attendance', 'Attendance', 'calendar', Academics],
    ['/attendance-log', 'Attendance reports', 'camera', AttendanceLog], ['/notices', 'Notice board', 'bell', NoticeBoard], ['/homework', 'Homework', 'clip', Homework], ['/enquiries', 'Admission enquiries', 'inbox', Enquiries],
    ...(u.institutionType === 'college' ? [['/grades', 'Courses and grades', 'grad', Grades]] : []), ['/analytics', 'Student analytics', 'chart', Dashboard]];
  // Staff see only what their school or college admin allowed. The admin changes this on the Staff page.
  if (u.role === 'staff') return [['/', 'Home', 'home', InstHome],
    ...(can(u, 'students.view') || can(u, 'students.create') ? [['/students', 'Students', 'users', Students]] : []),
    ...(can(u, 'marks.enter') ? [['/marks', 'Enter marks', 'upload', Marks]] : []), ...(can(u, 'marksheets.view') ? [['/marksheets', 'Marksheets', 'file', ClassMarksheets]] : []),
    ...(can(u, 'attendance.mark') ? [['/attendance', 'Mark attendance', 'calendar', Academics]] : []), ['/checkin', 'My check-in', 'camera', StaffCheckin], ['/chat', 'Chat and meetings', 'inbox', Chat], ['/timetable', 'Timetable', 'calendar', Timetable], ['/library', 'Library', 'book', Library], ['/ptm', 'Meetings with teachers', 'users', Ptm], ['/leave', 'Leave', 'clip', Leave], ['/payslips', 'Payslips', 'rupee', Payslips], ['/my-plan', 'My plan', 'clock', MyPlan], ...(can(u, 'analytics.view') || can(u, 'fees.view') ? [['/reports', 'Reports', 'chart', Reports]] : []), ...(can(u, 'notices.post') ? [['/announce', 'Announce test', 'bell', AnnounceTest]] : []),
    ...(can(u, 'attendance.view') ? [['/attendance-log', 'Attendance reports', 'camera', AttendanceLog]] : []),
    ['/notices', 'Notice board', 'bell', NoticeBoard], ['/homework', 'Homework', 'clip', Homework], ...(can(u, 'enquiries.manage') ? [['/enquiries', 'Admission enquiries', 'inbox', Enquiries]] : []),
    ...(u.institutionType === 'college' && can(u, 'grades.manage') ? [['/grades', 'Courses and grades', 'grad', Grades]] : []),
    ...(can(u, 'analytics.view') ? [['/analytics', 'Student analytics', 'chart', Dashboard]] : [])];
  if (u.role === 'learner') return [['/', 'Practice', 'book', Practice], ['/library', 'Papers and books', 'file', PaperBooks], ['/sample-paper', 'Sample papers (free)', 'file', AutoPaper], ['/progress', 'My progress', 'spark', Growth], ['/my-plan', 'My plan', 'clock', MyPlan], ['/upgrade', 'Paid plan', 'rupee', Pricing]];
  return [['/', 'Dashboard', 'home', Home], ['/profile', 'My profile', 'user', MyProfile], ['/practice', 'Practice test', 'book', Practice], ['/library', 'Papers and books', 'file', PaperBooks], ['/sample-paper', 'Sample papers (free)', 'file', AutoPaper], ['/progress', 'My progress', 'spark', Growth], ['/timetable', 'Timetable', 'calendar', Timetable], ['/marksheet', 'Marksheet', 'file', Marksheet], ['/attendance', 'Attendance', 'calendar', Academics], ['/homework', 'Homework', 'clip', Homework], ['/notices', 'Notice board', 'bell', NoticeBoard], ['/chat', 'Chat and meetings', 'inbox', Chat], ['/library', 'Library', 'book', Library], ['/ptm', 'Meetings with teachers', 'users', Ptm], ['/fees', 'Fees', 'rupee', Fees], ['/my-plan', 'My plan', 'clock', MyPlan], ['/upgrade', 'Paid plan', 'rupee', Pricing],
    ...(u.institutionType === 'college' ? [['/courses', 'My courses', 'list', MyCourses], ['/performance', 'CGPA and SGPA', 'chart', Performance], ['/gradesheet', 'Grade sheet', 'grad', GradeSheet]] : [])];
};
const ROLE = { student: 'Student', staff: 'Staff', institution: 'School or college', superadmin: 'Platform admin', learner: 'Self learner' };

function Shell({ user: first }) {
  // Refreshed from the server on load, so a change of staff permissions shows up in the menu
  const [user, setUser] = useState(first), [open, setOpen] = useState(false), loc = useLocation(), nav = NAV(user);
  useEffect(() => { setOpen(false); }, [loc.pathname]);
  useEffect(() => { api('/auth/me').then((u) => { localStorage.setItem('user', JSON.stringify(u)); setUser(u); }).catch(() => {}); }, []);
  const plan = usePlan(), showPlan = plan && user.role !== 'superadmin';
  const initials = user.name.split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex h-screen flex-col lg:flex-row">
      <Notifier />
      <header className="no-print flex items-center justify-between bg-ink px-4 py-3 text-white lg:hidden">
        <Logo dark />
        <button aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(!open)} className="rounded-lg p-1.5 hover:bg-white/10"><Icon name={open ? 'x' : 'menu'} /></button>
      </header>
      <aside className={`no-print fixed inset-x-0 bottom-0 top-[52px] z-30 flex w-full flex-col bg-ink text-white transition lg:static lg:w-64 lg:shrink-0 ${open ? '' : 'hidden lg:flex'}`}>
        <div className="hidden px-5 py-6 lg:block"><Logo dark className="!text-2xl" /></div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3 lg:py-0" aria-label="Main">
          {nav.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white text-ink' : 'text-white/80 hover:bg-white/10'}`}>
              <Icon name={icon} className="h-[18px] w-[18px]" />{tr(label)}</NavLink>))}
        </nav>
        {showPlan && (
          <NavLink to="/my-plan" className={`mx-3 mb-2 block rounded-lg px-3 py-2 text-xs font-semibold ${plan.premium ? (plan.expiringSoon ? 'bg-amber-400 text-ink' : 'bg-mint/20 text-white') : plan.expired ? 'bg-rose2 text-white' : 'bg-white/10 text-white/80'}`}>
            {plan.premium ? `Paid · ${timeLeft(plan.expiry)} left` : plan.expired ? 'Paid plan ended · Renew' : 'Free plan · See Paid'}
          </NavLink>)}
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mark font-bold text-ink">{initials}</span>
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{user.name}</p><p className="truncate text-xs text-white/60">{user.role === 'staff' && user.designation ? user.designation : ROLE[user.role]}{user.institution && user.role !== 'learner' ? ` at ${user.institution}` : ''}</p></div>
          </div>
          <button onClick={() => setLang(getLang() === 'hi' ? 'en' : 'hi')} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10" aria-label="Change language">{getLang() === 'hi' ? 'English' : 'हिन्दी'}</button>
          <button onClick={logout} className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm hover:bg-white/10"><Icon name="logout" className="h-4 w-4" />Log out</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">
          <PlanBar />
          <Routes>
            {nav.map(([to, , , Page]) => <Route key={to} path={to} element={<Page />} />)}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function AppInner() {
  const user = getUser(), { pathname } = useLocation();
  // Public pages open for everyone, signed in or not
  if (/^\/(schools|school\/|pricing|about)/.test(pathname)) return <Routes><Route path="/about" element={<About />} /><Route path="/pricing" element={<Pricing />} /><Route path="/schools" element={<Schools />} /><Route path="/school/:id" element={<PublicSchool />} /></Routes>;
  if (!user) return <Routes><Route path="/" element={<Landing />} /><Route path="/login" element={<Login />} /><Route path="/enquiry" element={<Enquiry />} /><Route path="/library" element={<PaperBooks />} /><Route path="*" element={<Navigate to="/" replace />} /></Routes>;
  return <Shell user={user} />;
}

export default function App() { return <><AppInner /><AiAssistant /></>; }
