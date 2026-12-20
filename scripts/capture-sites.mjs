// Captures a 1440x1000 screenshot of every website in src/data/websites.js
// into images/websites/<id>.png using the locally installed Google Chrome.
// Usage: npm run capture            (all sites)
//        npm run capture -- stripe  (one site by id)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { websites } from '../src/data/websites.js';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const outDir = resolve('images/websites');
mkdirSync(outDir, { recursive: true });

const only = process.argv[2];
for (const site of websites.filter((s) => !only || s.id === only)) {
  const out = resolve(outDir, `${site.id}.png`);
  try {
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
      '--window-size=1440,1000', '--virtual-time-budget=8000',
      `--screenshot=${out}`, site.url,
    ], { stdio: 'ignore', timeout: 45000 });
    console.log(existsSync(out) ? `ok   ${site.id}` : `miss ${site.id}`);
  } catch (e) {
    console.log(`fail ${site.id}: ${e.message.split('\n')[0]}`);
  }
}
