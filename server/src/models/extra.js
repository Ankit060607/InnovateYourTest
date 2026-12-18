import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;

// Chat: one Conv per direct pair or group. Every message is stored forever; only admins can read other people's chats (routes/chat.js /audit)
export const Conv = model('Conv', new Schema({
  institution: { type: id, index: true }, kind: { type: String, enum: ['direct', 'group'], default: 'direct' }, name: String,
  members: [{ type: id, index: true }], pair: { type: String, index: true }, createdBy: id,
  lastText: String, lastAt: { type: Date, default: Date.now }, lastSender: id, reads: { type: Schema.Types.Mixed, default: {} },
}, { timestamps: true, minimize: false }));

export const Msg = model('Msg', new Schema({
  conv: { type: id, index: true }, institution: id, sender: id, senderName: String,
  text: String, kind: { type: String, enum: ['text', 'meeting'], default: 'text' }, link: String,
}, { timestamps: true }));

// Popup + mail notifications
export const Notif = model('Notif', new Schema({
  user: { type: id, index: true }, title: String, body: String, link: String, kind: String, ref: String, read: { type: Boolean, default: false },
}, { timestamps: true }));

export const TestAnn = model('TestAnn', new Schema({
  institution: { type: id, index: true }, title: String, subject: String, when: String, note: String, byName: String, count: Number,
}, { timestamps: true }));

// Platform settings (plan prices live here: key = 'plans')
export const Setting = model('Setting', new Schema({ key: { type: String, unique: true }, value: Schema.Types.Mixed }));

export const Payment = model('Payment', new Schema({
  institution: { type: id, index: true }, user: id, plan: String, months: Number, amount: Number,
  orderId: { type: String, index: true }, paymentId: String, status: { type: String, default: 'created' },
  billing: Schema.Types.Mixed, expiresAt: Date, paidAt: Date, scope: { type: String, default: 'institution' },
}, { timestamps: true }));
