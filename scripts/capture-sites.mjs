// Screenshots with the locally installed Google Chrome (headless).
//
//   npm run capture                every site in src/data/websites.js -> images/websites/<id>.png
//   npm run capture -- stripe      one site, by id
//   node scripts/capture-sites.mjs --url https://linear.app/pricing --out /tmp/linear-pricing.png [--height 1600]
//                                  any page, saved where you say (the ui-taste skill uses this
//                                  to look past a website's first screen)
//
// Set CHROME_PATH if Chrome is installed somewhere else.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, renameSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { websites } from '../src/data/websites.js';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const REPO = fileURLToPath(new URL('..', import.meta.url));
const WIDTH = 1440;

// Capture into a temporary file first, so a failed run never replaces a good screenshot.
function capture(url, out, height) {
  mkdirSync(dirname(out), { recursive: true });
  const tmp = out.replace(/\.png$/i, '') + '.tmp.png';
  rmSync(tmp, { force: true });
  try {
    execFileSync(CHROME, [
      '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
      `--window-size=${WIDTH},${height}`, '--virtual-time-budget=8000',
      `--screenshot=${tmp}`, url,
    ], { stdio: 'ignore', timeout: 45000 });
  } catch (e) {
    rmSync(tmp, { force: true });
    throw e;
  }
  if (!existsSync(tmp)) return false;
  renameSync(tmp, out);
  return true;
}

const args = process.argv.slice(2);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};

if (args.includes('--url')) {
  const url = option('--url');
  const out = option('--out');
  const height = Number(option('--height') || 1600);
  if (!/^https?:\/\//.test(url || '') || !out || !(height > 0)) {
    console.error('Usage: node scripts/capture-sites.mjs --url <http(s) url> --out <file.png> [--height 1600]');
    process.exit(1);
  }
  try {
    const ok = capture(url, resolve(out), height);
    console.log(ok ? `ok   ${resolve(out)}` : `miss ${url}`);
    process.exit(ok ? 0 : 1);
  } catch (e) {
    console.log(`fail ${url}: ${e.message.split('\n')[0]}`);
    process.exit(1);
  }
} else {
  const only = args[0];
  const sites = websites.filter((s) => !only || s.id === only);
  if (only && !sites.length) {
    console.error(`No website with id "${only}" in src/data/websites.js`);
    process.exit(1);
  }
  for (const site of sites) {
    try {
      const ok = capture(site.url, resolve(REPO, 'images/websites', `${site.id}.png`), 1000);
      console.log(ok ? `ok   ${site.id}` : `miss ${site.id}`);
    } catch (e) {
      console.log(`fail ${site.id}: ${e.message.split('\n')[0]}`);
    }
  }
}
