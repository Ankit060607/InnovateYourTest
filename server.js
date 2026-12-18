// Start file for Hostinger (Node.js app: "Entry file" = server.js) and for `npm start`.
// It is plain CommonJS on purpose: every host can start it, and it then loads the real server (ES modules) from server/src.
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
import('./server/src/index.js').catch((e) => { console.error('Could not start InnovateYourTest:', e); process.exit(1); });
