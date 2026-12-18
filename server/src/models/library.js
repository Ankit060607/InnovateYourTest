import mongoose from 'mongoose';
const { Schema, model } = mongoose;

// A "pack" is what the student buys: for one kind (paper or book), board, class and subject.
// The platform admin sets the price and how many previous-year papers it shows.
const pack = new Schema({
  kind: { type: String, enum: ['paper', 'book'], required: true },
  board: { type: String, required: true },
  classLevel: { type: String, required: true },          // "Class 10"
  subject: { type: String, required: true },
  title: String,
  price: { type: Number, default: 0, min: 0 },            // rupees, 0 = free
  paperCount: { type: Number, default: 10, min: 1, max: 10 }, // papers: the latest N years are shown
  link: String,                                           // books: official free book page (NCERT etc). Students are sent straight there
  active: { type: Boolean, default: true },
}, { timestamps: true });
pack.index({ kind: 1, board: 1, classLevel: 1, subject: 1 }, { unique: true });
export const LibPack = model('LibPack', pack);

// One uploaded file (a paper of one year, or a book / chapter). The file itself lives in server/private/library, never in a public folder.
export const LibItem = model('LibItem', new Schema({
  pack: { type: Schema.Types.ObjectId, ref: 'LibPack', index: true },
  title: { type: String, required: true },
  year: Number,                                           // papers only
  examType: String,                                       // papers only: Board exam, Half yearly...
  file: String, size: Number, pages: Number,
}, { timestamps: true }));

export const LibPurchase = model('LibPurchase', new Schema({
  user: { type: Schema.Types.ObjectId, index: true },
  pack: { type: Schema.Types.ObjectId, ref: 'LibPack', index: true },
  amount: Number, orderId: { type: String, index: true }, paymentId: String,
  status: { type: String, enum: ['created', 'paid'], default: 'created' },
}, { timestamps: true }));

// Sample papers written by AI on request (free for everyone, nothing to upload or pay). Free plan: standard AI. Paid plan: premium AI. If the AI is busy the built-in paper maker is used (provider = builtin).
export const LibAuto = model('LibAuto', new Schema({
  user: { type: Schema.Types.ObjectId, index: true },
  board: String, classLevel: String, subject: String, totalMarks: Number, provider: String,
  data: Schema.Types.Mixed,
}, { timestamps: true }));
