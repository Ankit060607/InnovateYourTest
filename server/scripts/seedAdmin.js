import '../src/env.js';
import mongoose from 'mongoose';
import { User } from '../src/models/index.js';
await mongoose.connect(process.env.MONGO_URI);
const email = process.env.ADMIN_EMAIL?.toLowerCase();
if (!email || !process.env.ADMIN_WHATSAPP) { console.log('Set ADMIN_EMAIL and ADMIN_WHATSAPP in .env first'); process.exit(1); }
await User.updateOne({ email }, { $set: { name: 'InnovateYourTest Admin', role: 'superadmin', whatsapp: process.env.ADMIN_WHATSAPP.replace(/\D/g, '') } }, { upsert: true });
console.log('Admin ready:', email); process.exit(0);
