import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const id = Schema.Types.ObjectId;
// Points, streak, badges per student
export const Stat = model('Stat', new Schema({ user: { type: id, unique: true }, institution: id, name: String, points: { type: Number, default: 0 }, streak: { type: Number, default: 0 }, best: { type: Number, default: 0 }, lastDay: String, badges: [String], weekPoints: { type: Number, default: 0 }, weekKey: String, dailyDone: String }, { timestamps: true }));
export const Timetable = model('Timetable', new Schema({ institution: { type: id, index: true }, classId: { type: id, index: true }, day: Number, period: Number, start: String, end: String, subject: String, teacher: String }));
// One flexible record type for library, transport, assets, PTM, leave, payslips
export const Rec = model('Rec', new Schema({ institution: { type: id, index: true }, kind: { type: String, index: true }, owner: id, ownerName: String, data: { type: Schema.Types.Mixed, default: {} }, status: String }, { timestamps: true, minimize: false }));
