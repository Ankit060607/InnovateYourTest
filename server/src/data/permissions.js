// What a staff member may do. The school or college admin switches these on or off for each staff member.
// Admin-only (never given to staff): Razorpay keys, approving staff, changing staff permissions.
export const PERMS = [
  { key: 'students.view', label: 'View students', group: 'Students' },
  { key: 'students.create', label: 'Add new students (admission)', group: 'Students' },
  { key: 'students.edit', label: 'Edit any student detail, including name, roll no, mobile and email', group: 'Students' },
  { key: 'attendance.mark', label: 'Mark student attendance (with camera photo)', group: 'Attendance' },
  { key: 'attendance.view', label: 'See attendance reports and photos', group: 'Attendance' },
  { key: 'marks.enter', label: 'Enter and upload marks', group: 'Exams' },
  { key: 'marksheets.view', label: 'View and print marksheets', group: 'Exams' },
  { key: 'grades.manage', label: 'Courses and grades (college)', group: 'Exams' },
  { key: 'homework.post', label: 'Post homework', group: 'Classroom' },
  { key: 'notices.post', label: 'Post notices and events', group: 'Classroom' },
  { key: 'analytics.view', label: 'See student analytics', group: 'Classroom' },
  { key: 'questions.manage', label: 'Use the question bank', group: 'Classroom' },
  { key: 'fees.view', label: 'See fees that are not yet paid', group: 'Money and admin' },
  { key: 'fees.manage', label: 'Add fees to a class', group: 'Money and admin' },
  { key: 'classes.manage', label: 'Add classes and set credits', group: 'Money and admin' },
  { key: 'enquiries.manage', label: 'Handle admission enquiries', group: 'Money and admin' },
];
export const ALL_PERMS = PERMS.map((p) => p.key);
// Given to every new staff member when they are approved. The admin can change this per person.
export const STAFF_DEFAULT = ALL_PERMS.filter((k) => !['fees.manage', 'classes.manage', 'enquiries.manage'].includes(k));
