import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const User = model('User', new Schema({
  name: String,
  email: { type: String, unique: true, required: [true, 'Email is required'], lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
  passwordHash: String,
  role: { type: String, enum: ['learner', 'superadmin', 'institution', 'student', 'staff', 'faculty', 'hod', 'placement', 'iqac', 'admin'], default: 'student' },
  institutionType: { type: String, enum: ['school', 'college'], default: 'college' },
  institution: String, institutionId: Schema.Types.ObjectId, classId: Schema.Types.ObjectId, whatsapp: String, erpId: String, rollNo: String, status: { type: String, default: 'Studying' },
  department: String,
  // staff only: pending until the school/college admin approves; permissions are set by that admin
  approval: { type: String, enum: ['approved', 'pending', 'rejected'], default: 'approved' },
  designation: String, permissions: [String], approvedAt: Date,
  programme: String,      // college: B.Com, BCA...  school: "Class 8"
  semester: Number,       // college only
  section: String,
  enrolmentNo: String,     // admission number given by the school
  guardianContact: String,
  profile: { type: Schema.Types.Mixed, default: {} },   // student details, see data/studentFields.js
  photo: { type: String, select: false },              // small JPEG, loaded only on the profile page
  createdBy: Schema.Types.ObjectId,
  plan: { type: String, enum: ['free', 'premium'], default: 'free' }, planExpiry: Date, planStart: Date, expiryMailed: Boolean, expiredNotified: Boolean, emailVerified: Boolean, phoneVerified: Boolean,
  consent: { type: Boolean, default: false },
  lastActive: Date,
}, { timestamps: true }));
User.schema.index({ erpId: 1 });

export const Question = model('Question', new Schema({
  skill: { type: String, index: true },   // subject, e.g. Mathematics
  chapter: { type: String, default: '' },
  level: String,            // "Class 6" or "B.Com"
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium' },
  text: String,
  options: [String],
  answerIndex: Number,
  explanation: String,
  source: { type: String, default: 'manual' }, // standard | premium | builtin | manual
  status: { type: String, enum: ['review', 'approved', 'rejected'], default: 'approved' },
  lastIssuedAt: Date,       // when a test last used this question (see the 10 minute rule in routes/tests.js)
}, { timestamps: true }));

// A student never sees the same question twice
const seen = new Schema({ student: Schema.Types.ObjectId, question: Schema.Types.ObjectId }, { timestamps: true });
seen.index({ student: 1, question: 1 }, { unique: true });
export const Seen = model('Seen', seen);

export const Attempt = model('Attempt', new Schema({
  student: { type: Schema.Types.ObjectId, ref: 'User', index: true },
  skill: String, level: String, chapter: String,
  questions: [{ question: Schema.Types.ObjectId, chosen: Number, correct: Boolean }],
  score: Number,            // percentage
  completed: { type: Boolean, default: false },
}, { timestamps: true }));

export const Audit = model('Audit', new Schema({
  user: Schema.Types.ObjectId, action: String, item: String,
  // who changed what and WHY (fee / payslip edits and deletes always carry a reason)
  institution: { type: Schema.Types.ObjectId, index: true }, kind: String, byName: String, reason: String, before: Schema.Types.Mixed, after: Schema.Types.Mixed,
}, { timestamps: true, minimize: false }));
