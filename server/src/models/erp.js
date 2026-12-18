import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;
export const key = (n = '') => n.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export const Institution = model('Institution', new Schema({
  name: String, nameKey: { type: String, index: true },
  uid: { type: String, unique: true },          // name + district + state: same name in another city is allowed
  type: { type: String, enum: ['school', 'college', 'other'], default: 'school' },
  state: String, district: String, code: String,
  claimedBy: id, verified: { type: Boolean, default: false },
  razorpay: { keyId: String, secretEnc: String },
  plan: { type: String, enum: ['free', 'premium'], default: 'free' }, planExpiry: Date, planStart: Date, expiryMailed: Boolean, expiredNotified: Boolean,
}, { timestamps: true }));

export const ClassRoom = model('ClassRoom', new Schema({
  institution: { type: id, index: true }, name: String,
  totalCredits: { type: Number, default: 0 },
  fees: [{ title: String, amount: Number, dueDate: Date, lateFee: Number, lateFeePerDay: Number }],
}));

export const Invoice = model('Invoice', new Schema({
  institution: { type: id, index: true }, student: { type: id, index: true }, classId: id,
  title: String, amount: Number, dueDate: Date,
  lateFee: { type: Number, default: 0 }, lateFeePerDay: { type: Number, default: 0 },   // optional late submission charge: fixed once overdue + per extra day
  scope: { type: String, default: 'class' },                                                // class = given to the whole class, student = given to selected students
  createdBy: id, createdByName: String, editedAt: Date, editedByName: String,
  status: { type: String, default: 'pending' }, orderId: String, paymentId: String, paidAt: Date, paidAmount: Number, lateCharged: Number,
}, { timestamps: true }));

const att = new Schema({
  institution: id, classId: id, date: String, records: [{ student: id, present: Boolean }],
  // filled when a staff member submits: proof photo taken in the app camera, who sent it and when
  photo: String, photoSource: { type: String, enum: ['camera', 'upload'] }, submittedBy: id, submittedByName: String, submittedAt: Date, revisions: { type: Number, default: 0 },
});
att.index({ classId: 1, date: 1 }, { unique: true });
export const Attendance = model('Attendance', att);

export const Result = model('Result', new Schema({
  institution: id, student: { type: id, index: true }, exam: String, subject: String, marks: Number, max: Number,
}, { timestamps: true }));

const otp = new Schema({ uid: { type: String, index: true }, hash: String, channel: String, tries: { type: Number, default: 0 }, expires: Date }, { timestamps: true });
otp.index({ expires: 1 }, { expireAfterSeconds: 600 });
export const Otp = model('Otp', otp);

export const Course = model('Course', new Schema({
  institution: id, classId: { type: id, index: true }, code: String, title: String, bucket: String,
  credits: Number, semester: Number, year: Number, session: String,
}));
const gr = new Schema({
  institution: id, student: { type: id, index: true }, course: id, code: String, title: String, bucket: String,
  credits: Number, semester: Number, year: Number, session: String, grade: String, attempt: { type: Number, default: 1 },
});
gr.index({ student: 1, course: 1 }, { unique: true });
export const Grade = model('Grade', gr);

// Staff own check-in (selfie), one per person per day
const ci = new Schema({ institution: { type: id, index: true }, staff: id, staffName: String, date: String, photo: String, photoSource: String, at: Date });
ci.index({ staff: 1, date: 1 }, { unique: true });
export const Checkin = model('Checkin', ci);

export const Notice = model('Notice', new Schema({
  institution: { type: id, index: true }, title: String, body: String, category: { type: String, default: 'Notice' }, link: String, pinned: Boolean, postedBy: id, postedByName: String,
}, { timestamps: true }));
export const Event = model('Event', new Schema({
  institution: { type: id, index: true }, title: String, description: String, date: String, endDate: String, place: String, postedBy: id, postedByName: String,
}, { timestamps: true }));
export const Homework = model('Homework', new Schema({
  institution: { type: id, index: true }, classId: { type: id, index: true }, className: String, subject: String, title: String, details: String, dueDate: String, postedBy: id, postedByName: String,
}, { timestamps: true }));
export const Enquiry = model('Enquiry', new Schema({
  institution: { type: id, index: true }, studentName: String, parentName: String, phone: String, email: String, classApplying: String, message: String,
  status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' },
}, { timestamps: true }));

// Demo and contact requests from the public website
export const Lead = model('Lead', new Schema({ name: String, phone: String, email: String, org: String, role: String, message: String, status: { type: String, enum: ['new', 'contacted', 'closed'], default: 'new' } }, { timestamps: true }));
