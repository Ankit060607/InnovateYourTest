// Builds the React website into client/dist. The ready-made build is already included in the zip, so this does nothing
// unless client/dist is missing (or you run `npm run build:force` after changing files inside client/src).
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const dist = path.join(__dirname, '..', 'client', 'dist', 'index.html');
if (fs.existsSync(dist) && process.env.FORCE_BUILD !== '1') { console.log('client/dist is already built, skipping the build.'); process.exit(0); }
const run = (c) => execSync(c, { stdio: 'inherit', cwd: path.join(__dirname, '..', 'client'), env: { ...process.env, NODE_ENV: 'development' } });
run('npm install --include=dev --no-audit --no-fund');
run('npm run build');
