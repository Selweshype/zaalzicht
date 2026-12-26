// `npm run build`: the real version when both keys are there, else the demo. Both end up in dist/.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

function run(...args) {
  const { status } = spawnSync(process.execPath, args, { stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1); // a failed build keeps the previous version online
}

const { TMDB_TOKEN, SHOWTIMES_TOKEN, VERCEL_ENV } = process.env;
// preview builds on Vercel must never use up requests
const live = Boolean(TMDB_TOKEN?.trim() && SHOWTIMES_TOKEN?.trim()) && (!VERCEL_ENV || VERCEL_ENV === 'production');

console.log(live ? 'Echte versie: films, posters en tijden ophalen.' : 'Demoversie.');
if (live) run('tools/live_data.mjs');
run('node_modules/vite/bin/vite.js', 'build', ...(live ? ['--mode', 'live'] : []));
