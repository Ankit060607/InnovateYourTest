import './env.js';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import tests from './routes/tests.js';
import analytics from './routes/analytics.js';
import institutions from './routes/institutions.js';
import erp from './routes/erp.js';
import erp2 from './routes/erp2.js';
import erp3 from './routes/erp3.js';
import staff from './routes/staff.js';
import campus from './routes/campus.js';
import students from './routes/students.js';
import pub from './routes/public.js';
import chat from './routes/chat.js';
import notify from './routes/notify.js';
import approvals from './routes/approvals.js';
import billing from './routes/billing.js';
import bot from './routes/bot.js';
import growth from './routes/growth.js';
import library from './routes/library.js';
import webhook from './routes/webhook.js';
import { auth, allow } from './middleware/auth.js';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

// A stray error must never take the whole website down (the host would restart it and users would see errors)
process.on('unhandledRejection', (e) => console.error('Unhandled promise error:', e?.message || e));
process.on('uncaughtException', (e) => console.error('Uncaught error:', e?.message || e));

const app = express();
app.set('trust proxy', true);   // Hostinger puts one or more proxies (LiteSpeed / CDN) in front of the app
app.disable('x-powered-by');
app.use(cors());
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' });
  if (req.secure || req.headers['x-forwarded-proto'] === 'https') res.set('Strict-Transport-Security', 'max-age=15552000');
  next();
});

// Health check (needs no database): open https://yourdomain.com/api/health
const db = { error: '' };
app.get('/api/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 ? 'connected' : db.error || 'connecting', env: process.env.NODE_ENV || 'development', uptimeSeconds: Math.round(process.uptime()) }));

// While the database is not connected, answer clearly instead of hanging for 10 seconds
app.use('/api', (req, res, next) => (mongoose.connection.readyState === 1 ? next() : res.status(503).json({ error: 'The server is starting. Please try again in a few seconds.' })));

// PDF uploads for the papers and books library arrive as raw bytes (up to 40 MB). Only the signed-in platform admin may send them,
// and this check runs BEFORE the body is read, so nobody else can make the server swallow 40 MB files.
app.use('/api/library/admin/packs/:id/items', auth, allow('superadmin'), express.raw({ type: () => true, limit: '40mb' }));
// the Razorpay webhook needs the exact bytes that Razorpay signed, so they are kept next to the parsed JSON
app.use(express.json({ limit: '5mb', verify: (req, res, buf) => { if (req.originalUrl.startsWith('/api/razorpay/webhook')) req.rawBody = buf; } }));
app.use('/api/razorpay', webhook);
app.use('/api/auth', authRoutes);
app.use('/api/tests', tests);
app.use('/api/analytics', analytics);
app.use('/api/institutions', institutions);
app.use('/api/erp', erp);
app.use('/api/erp', erp2);
app.use('/api/erp', erp3);
app.use('/api/staff', staff);
app.use('/api/campus', campus);
app.use('/api/students', students);
app.use('/api/public', pub);
app.use('/api/chat', chat);
app.use('/api/notify', notify);
app.use('/api/approvals', approvals);
app.use('/api/billing', billing);
app.use('/api/bot', bot);
app.use('/api/growth', growth);
app.use('/api/library', library);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Production: serve the built React app from the same server (client/dist is already built and included)
const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
if (fs.existsSync(path.join(dist, 'index.html'))) {
  // files in /assets have a hash in their name, so they can be cached for a year; index.html must always be fresh
  app.use(express.static(dist, { index: false, maxAge: '7d', setHeaders: (res, f) => { if (/[\\/]assets[\\/]/.test(f)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); } }));
  app.get('*', (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(dist, 'index.html')); });
} else {
  console.error('client/dist is missing, so only the API works. Run:  cd client && npm install && npm run build');
}
app.use((e, req, res, next) => {
  if (res.headersSent) return next(e);
  if (e.type === 'entity.too.large') return res.status(413).json({ error: 'The file or data is too large.' });
  if (e.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad request data.' });
  console.error('Request failed:', req.method, req.originalUrl, e.message);
  res.status(e.status && e.status < 500 ? e.status : 500).json({ error: e.status && e.status < 500 ? e.message : process.env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : e.message });
});

// Start listening FIRST (Hostinger needs the port to answer quickly), then connect to the database. A failed connection is retried
// every 10 seconds instead of killing the app, so a short Atlas hiccup never leaves the site down.
const port = process.env.PORT || 5000;
app.listen(port, () => console.log(`InnovateYourTest running on port ${port} (${process.env.NODE_ENV || 'development'})`));

mongoose.connection.on('disconnected', () => console.error('MongoDB disconnected, reconnecting…'));
async function connect() {
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 15000 });
    db.error = ''; console.log('MongoDB connected');
  } catch (e) {
    db.error = 'database error: ' + e.message.slice(0, 120);
    console.error('\nCould not connect to MongoDB: ' + e.message);
    if (!process.env.MONGO_URI) console.error('MONGO_URI is not set. Add it in the Hostinger panel (Environment variables) or in server/.env.');
    else if (/bad auth|authentication/i.test(e.message)) console.error('The username or password in MONGO_URI is wrong. In MongoDB Atlas: Database Access > Edit user > set a password with only letters and numbers, then put it in MONGO_URI.');
    else if (/ENOTFOUND|ECONNREFUSED|timed out|selection|whitelist/i.test(e.message)) console.error('In MongoDB Atlas: Network Access > Add IP Address > Allow access from anywhere (0.0.0.0/0). Hostinger servers use shared IPs.');
    setTimeout(connect, 10000);
  }
}
connect();
