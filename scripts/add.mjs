// Adds one reference from the terminal, the same way the gallery does.
//
//   npm run add -- https://raycast.com
//   npm run add -- ~/Desktop/a.png ~/Desktop/b.png            one reference, two screenshots
//   npm run add -- https://raycast.com ~/Desktop/pricing.png  a website plus your own screenshots
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { prepareUpload } from '../server/image.mjs';
import { addReference } from '../server/jobs.mjs';
import { findEntry } from '../server/store.mjs';

const args = process.argv.slice(2);
// npm runs this in the repo, but paths are relative to where the command was typed.
const at = (path) => resolve(process.env.INIT_CWD || process.cwd(), path);
const files = args.filter((a) => existsSync(at(a)));
const missing = args.find((a) => !files.includes(a) && !/^https?:/.test(a) && /\.(png|jpe?g|webp|avif|gif|heic)$/i.test(a));
if (missing) {
  console.error(`There is no file at ${at(missing)}`);
  process.exit(1);
}
const links = args.filter((a) => !files.includes(a));
if (!args.length || links.length > 1) {
  console.error('Usage: npm run add -- <website link> and/or <image files>, for one reference at a time');
  process.exit(1);
}
try {
  const uploads = await Promise.all(files.map(async (f) => prepareUpload(await readFile(at(f)))));
  const name = files.length ? basename(files[0]).replace(/\.\w+$/, '') : '';
  const { id, warning } = await addReference({ url: links[0], uploads, name }, (step) => console.log(`${step}...`));
  if (warning) console.log(warning);
  const { entry } = await findEntry(id);
  console.log(`Added ${entry.title} (${id})\n${JSON.stringify(entry, null, 2)}`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
