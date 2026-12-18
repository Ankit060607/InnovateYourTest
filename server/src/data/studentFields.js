// Every detail a school can keep about a student. Staff fill what they know at admission.
// The student can fill or change everything here after login, EXCEPT the locked fields below.
// Locked fields (name, roll no, mobile, email) can be changed only by staff with the "students.edit" permission.
export const LOCKED = ['name', 'rollNo', 'whatsapp', 'email'];
const G = ['Male', 'Female', 'Other'], BG = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], CAT = ['General', 'OBC', 'SC', 'ST', 'EWS'];
export const SECTIONS = [
  { title: 'Personal', fields: [
    { key: 'dob', label: 'Date of birth', type: 'date' }, { key: 'gender', label: 'Gender', type: 'select', options: G },
    { key: 'bloodGroup', label: 'Blood group', type: 'select', options: BG }, { key: 'category', label: 'Category', type: 'select', options: CAT },
    { key: 'religion', label: 'Religion' }, { key: 'motherTongue', label: 'Mother tongue' }, { key: 'nationality', label: 'Nationality' }] },
  { title: 'Father', fields: [
    { key: 'fatherName', label: 'Father’s name' }, { key: 'fatherOccupation', label: 'Occupation' }, { key: 'fatherPhone', label: 'Mobile', type: 'tel' }, { key: 'fatherEmail', label: 'Email', type: 'email' }] },
  { title: 'Mother', fields: [
    { key: 'motherName', label: 'Mother’s name' }, { key: 'motherOccupation', label: 'Occupation' }, { key: 'motherPhone', label: 'Mobile', type: 'tel' }] },
  { title: 'Guardian (if not parents)', fields: [
    { key: 'guardianName', label: 'Guardian name' }, { key: 'guardianRelation', label: 'Relation' }, { key: 'guardianPhone', label: 'Mobile', type: 'tel' },
    { key: 'familyIncome', label: 'Yearly family income (₹)', type: 'number' }] },
  { title: 'Address', fields: [
    { key: 'address', label: 'Current address', type: 'textarea', wide: true }, { key: 'city', label: 'City' }, { key: 'district', label: 'District' },
    { key: 'state', label: 'State' }, { key: 'pincode', label: 'PIN code' }, { key: 'permAddress', label: 'Permanent address (if different)', type: 'textarea', wide: true }] },
  { title: 'Previous school', fields: [
    { key: 'prevSchool', label: 'Previous school' }, { key: 'prevClass', label: 'Last class passed' }, { key: 'prevPercent', label: 'Last result (%)', type: 'number' },
    { key: 'tcNumber', label: 'Transfer certificate no.' }, { key: 'board', label: 'Board', type: 'select', options: ['CBSE', 'ICSE', 'UP Board', 'Other'] },
    { key: 'medium', label: 'Medium', type: 'select', options: ['English', 'Hindi', 'Other'] }] },
  { title: 'Health and emergency', fields: [
    { key: 'medical', label: 'Allergies or medical conditions', type: 'textarea', wide: true }, { key: 'emergencyName', label: 'Emergency contact name' },
    { key: 'emergencyRelation', label: 'Relation' }, { key: 'emergencyPhone', label: 'Emergency mobile', type: 'tel' }] },
  { title: 'School life', fields: [
    { key: 'admissionDate', label: 'Admission date', type: 'date', staffOnly: true }, { key: 'house', label: 'House' }, { key: 'transport', label: 'Transport', type: 'select', options: ['School bus', 'Own vehicle', 'Walking', 'Other'] },
    { key: 'busRoute', label: 'Bus route' }, { key: 'pickupPoint', label: 'Pick-up point' }, { key: 'hobbies', label: 'Hobbies and interests' },
    { key: 'languages', label: 'Languages known' }, { key: 'siblings', label: 'Brothers and sisters in this school', type: 'textarea', wide: true }] },
];
export const FIELDS = SECTIONS.flatMap((s) => s.fields);
export const KEYS = FIELDS.map((f) => f.key);
export const STUDENT_KEYS = FIELDS.filter((f) => !f.staffOnly).map((f) => f.key);

// Keeps only known keys, trims text, checks select lists. Returns { clean, error }.
export function cleanProfile(input = {}, allowed = KEYS) {
  const clean = {};
  for (const f of FIELDS) {
    if (!allowed.includes(f.key) || !(f.key in input)) continue;
    let v = input[f.key];
    if (v === null || v === undefined || v === '') { clean[f.key] = ''; continue; }
    v = String(v).trim().slice(0, f.type === 'textarea' ? 500 : 120);
    if (f.type === 'select' && v && !f.options.includes(v)) return { error: `Choose a valid ${f.label}` };
    if (f.type === 'date' && v && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return { error: `${f.label} must be a date` };
    if (f.type === 'tel' && v && v.replace(/\D/g, '').length < 10) return { error: `${f.label} must have 10 digits` };
    if (f.type === 'email' && v && !/^\S+@\S+\.\S+$/.test(v)) return { error: `${f.label} is not a valid email` };
    if (f.type === 'number' && v && !Number.isFinite(Number(v))) return { error: `${f.label} must be a number` };
    if (f.key === 'pincode' && v && !/^\d{6}$/.test(v)) return { error: 'PIN code must be 6 digits' };
    clean[f.key] = v;
  }
  return { clean };
}
// Share of the fields above that are filled in, 0 to 100 (photo counts as one more)
export const completeness = (profile = {}, photo) => {
  const filled = KEYS.filter((k) => String(profile[k] ?? '').trim()).length + (photo ? 1 : 0);
  return Math.round((filled / (KEYS.length + 1)) * 100);
};
