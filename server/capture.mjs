// Screenshots with the locally installed Google Chrome (headless).
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { UserError } from './store.mjs';

const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIDTH = 1440;

const run = (args, timeout) => new Promise((resolve, reject) => {
  execFile(CHROME, args, { timeout, killSignal: 'SIGKILL' }, (error) => (error ? reject(error) : resolve()));
});

// Captures into a temporary folder and copies on success, so a failed run never
// replaces a good screenshot. Some sites never settle, so a second try waits less.
export async function capture(url, out, height = 1000) {
  if (!existsSync(CHROME)) throw new UserError('Google Chrome is needed for screenshots. Install it, or set CHROME_PATH.');
  const dir = await mkdtemp(join(tmpdir(), 'taste-'));
  const shot = join(dir, 'shot.png');
  try {
    for (const [budget, timeout] of [[8000, 40000], [3000, 30000]]) {
      try {
        await run([
          '--headless=new', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--no-first-run',
          `--user-data-dir=${join(dir, `profile-${budget}`)}`,
          `--window-size=${WIDTH},${height}`, `--virtual-time-budget=${budget}`,
          `--screenshot=${shot}`, url,
        ], timeout);
      } catch { /* the check below decides */ }
      if (existsSync(shot)) {
        await mkdir(dirname(out), { recursive: true });
        await copyFile(shot, out);
        return;
      }
    }
    throw new UserError(`Couldn't take a screenshot of ${new URL(url).hostname}. Check the link, or drop in your own screenshot.`);
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
  }
}
