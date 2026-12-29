// Screenshots with the locally installed Google Chrome (headless).
//
//   npm run capture                every website in the library -> images/websites/<id>.png
//   npm run capture -- stripe      one website, by id
//   node scripts/capture-sites.mjs --url https://linear.app/pricing --out /tmp/linear-pricing.png [--height 1600]
//                                  any page, saved where you say (the ui-taste skill uses this
//                                  to look past a website's first screen)
//
// Set CHROME_PATH if Chrome is installed somewhere else.
import { resolve } from 'node:path';
import { capture } from '../server/capture.mjs';
import { retakeScreenshot } from '../server/jobs.mjs';
import { readWebsites } from '../server/store.mjs';

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

if (args.includes('--url')) {
  const url = option('--url');
  const out = option('--out');
  const height = Number(option('--height') || 1600);
  if (!/^https?:\/\//.test(url || '') || !out || !(height > 0)) {
    console.error('Usage: node scripts/capture-sites.mjs --url <http(s) url> --out <file.png> [--height 1600]');
    process.exit(1);
  }
  try {
    await capture(url, resolve(out), height);
    console.log(`ok   ${resolve(out)}`);
  } catch (error) {
    console.log(`fail ${url}: ${error.message}`);
    process.exit(1);
  }
} else {
  const [only] = args;
  const sites = (await readWebsites()).filter((s) => !only || s.id === only);
  if (!sites.length) {
    console.error(`No website with id "${only}" in src/data/websites.json`);
    process.exit(1);
  }
  for (const { id } of sites) {
    await retakeScreenshot(id).then(() => console.log(`ok   ${id}`), (error) => console.log(`fail ${id}: ${error.message}`));
  }
}
