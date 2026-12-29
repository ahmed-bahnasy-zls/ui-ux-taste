// The library on disk: two JSON files plus the images they describe.
//   src/data/designs.json    screenshots, keyed by file name in images/
//   src/data/websites.json   websites, each with images/websites/<id>.png
// Either kind can have `moreImages`: further screenshots of the same design, in images/more/.
// Everything that changes the library goes through this file.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO = fileURLToPath(new URL('..', import.meta.url));
export const DATA = {
  designs: join(REPO, 'src/data/designs.json'),
  websites: join(REPO, 'src/data/websites.json'),
};
export const IMAGES = join(REPO, 'images');
export const SITE_IMAGES = join(IMAGES, 'websites');
export const MORE_IMAGES = join(IMAGES, 'more');
const IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.gif']);

// An error whose message is written for the person using the app.
export class UserError extends Error {}

const LISTS = { tags: 12, components: 24, palette: 8, steal: 8 };
const TEXTS = { title: 120, category: 60, type: 200, notes: 1200 };
const ORDER = ['id', 'title', 'url', 'library', 'category', 'tags', 'components', 'palette', 'type', 'notes', 'steal', 'moreImages', 'added', 'captured'];

const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
export const readDesigns = () => readJson(DATA.designs);
export const readWebsites = () => readJson(DATA.websites);

// One field per line and lists on one line: small diffs, and cheap for Claude to read.
const line = (v) => (Array.isArray(v) ? `[${v.map((x) => JSON.stringify(x)).join(', ')}]` : JSON.stringify(v));
const block = (entry) => {
  const keys = Object.keys(entry).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return `{\n${keys.map((k) => `    ${JSON.stringify(k)}: ${line(entry[k])}`).join(',\n')}\n  }`;
};
export const formatDesigns = (designs) =>
  `{\n${Object.entries(designs).map(([file, e]) => `  ${JSON.stringify(file)}: ${block(e)}`).join(',\n')}\n}\n`;
export const formatWebsites = (websites) => `[\n${websites.map((e) => `  ${block(e)}`).join(',\n')}\n]\n`;

async function writeAtomic(file, text) {
  const tmp = `${file}.tmp`;
  await writeFile(tmp, text);
  await rename(tmp, file);
}

// Several references can be added at once, so writes wait their turn.
let queue = Promise.resolve();
function locked(work) {
  const run = queue.then(work);
  queue = run.catch(() => {});
  return run;
}
const changeDesigns = (change) => locked(async () => {
  const designs = await readDesigns();
  const result = await change(designs);
  await writeAtomic(DATA.designs, formatDesigns(designs));
  return result;
});
const changeWebsites = (change) => locked(async () => {
  const websites = await readWebsites();
  const result = await change(websites);
  await writeAtomic(DATA.websites, formatWebsites(websites));
  return result;
});

export function normalizeUrl(input) {
  const text = String(input || '').trim();
  const withScheme = /^[a-z][a-z\d+.-]*:/i.test(text) && !/^[\w.-]+:\d+/.test(text) ? text : `${/^(localhost|127\.)/.test(text) ? 'http' : 'https'}://${text}`;
  let url;
  try {
    url = new URL(withScheme);
  } catch {
    throw new UserError(`"${text.slice(0, 80)}" isn't a website link.`);
  }
  if (!['http:', 'https:'].includes(url.protocol) || (!url.hostname.includes('.') && url.hostname !== 'localhost')) {
    throw new UserError(`"${text.slice(0, 80)}" isn't a website link.`);
  }
  url.hash = '';
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|fbclid|gclid|ref$|ref_)/i.test(key)) url.searchParams.delete(key);
  }
  return url.toString();
}

const urlKey = (value) => {
  const url = new URL(value);
  return url.hostname.replace(/^www\./, '') + url.pathname.replace(/\/+$/, '') + url.search;
};
export async function findWebsiteByUrl(url) {
  return (await readWebsites()).find((w) => urlKey(w.url) === urlKey(url));
}

// Keep only known fields, trimmed and in range. `partial` leaves out what wasn't sent.
export function cleanEntry(input, { partial = false } = {}) {
  const out = {};
  for (const [key, max] of Object.entries(TEXTS)) {
    if (input[key] === undefined && partial) continue;
    out[key] = String(input[key] ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  }
  for (const [key, max] of Object.entries(LISTS)) {
    if (input[key] === undefined && partial) continue;
    const seen = new Set();
    out[key] = (Array.isArray(input[key]) ? input[key] : [])
      .map((v) => String(v).replace(/\s+/g, ' ').trim().slice(0, 200))
      .map((v) => (key === 'palette' ? v.toUpperCase() : v))
      .filter((v) => v && !seen.has(v.toLowerCase()) && seen.add(v.toLowerCase()))
      .slice(0, max);
  }
  const bad = (out.palette || []).find((c) => !/^#[0-9A-F]{6}$/.test(c));
  if (bad) throw new UserError(`"${bad}" isn't a color. Use six-digit hex values like #1A1814.`);
  if (out.title === '') throw new UserError('Give it a title.');
  if (out.category === '') out.category = 'Uncategorized';
  if (input.url !== undefined) out.url = input.url ? normalizeUrl(input.url) : '';
  if (input.library !== undefined && input.library) out.library = String(input.library).slice(0, 80);
  return out;
}

const slug = (text) => String(text).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function websiteId(url, taken) {
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '').split('.').slice(0, -1).join('-') || hostname;
  const base = slug(`${host} ${pathname}`) || 'website';
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  return id;
}

const fileFor = (name, { hash, ext }) => `${slug(name) || 'screenshot'}-${hash.slice(0, 8)}${ext}`;

// Saves further screenshots of one design and returns their file names.
async function saveMore(name, uploads) {
  if (uploads.length) await mkdir(MORE_IMAGES, { recursive: true });
  const files = [];
  for (const upload of uploads) {
    const file = fileFor(name, upload);
    if (!files.includes(file)) files.push(file);
    await writeFile(join(MORE_IMAGES, file), upload.bytes);
  }
  return files;
}

export function addWebsite({ url, image, uploads = [], entry }) {
  return changeWebsites(async (websites) => {
    if (websites.some((w) => urlKey(w.url) === urlKey(url))) throw new UserError('That website is already in your library.');
    const id = websiteId(url, new Set(websites.map((w) => w.id)));
    const now = new Date().toISOString();
    const website = { id, ...cleanEntry({ ...entry, url }), added: now, captured: now };
    const more = await saveMore(id, uploads);
    if (more.length) website.moreImages = more;
    await mkdir(SITE_IMAGES, { recursive: true });
    await copyFile(image, join(SITE_IMAGES, `${id}.png`));
    websites.push(website);
    return id;
  });
}

// The first screenshot is the cover; the rest belong to the same reference.
export async function addScreenshots({ uploads: [cover, ...rest], name, entry }) {
  const title = entry.title || name;
  const file = fileFor(title, cover);
  const more = await saveMore(title, rest);
  await changeDesigns((designs) => {
    designs[file] = { ...cleanEntry(entry), ...(more.length && { moreImages: more }), added: new Date().toISOString() };
  });
  // Notes first, then the image: the gallery shows a card as soon as the image exists.
  await writeFile(join(IMAGES, file), cover.bytes);
  return file;
}

// The reference that already has this exact image, if any.
export async function findDuplicate(hash) {
  const more = new Map();
  for (const [id, e] of [...Object.entries(await readDesigns()), ...(await readWebsites()).map((w) => [w.id, w])]) {
    for (const file of e.moreImages || []) more.set(file, id);
  }
  const files = [...(await screenshotFiles()).map((f) => [join(IMAGES, f), f]), ...[...more].map(([f, id]) => [join(MORE_IMAGES, f), id])];
  for (const [path, id] of files) {
    if (path.includes(`-${hash.slice(0, 8)}.`)) return id;
    const bytes = await readFile(path).catch(() => null);
    if (bytes && createHash('sha256').update(bytes).digest('hex') === hash) return id;
  }
  return null;
}

// A reference is either a website id or the file name of a screenshot.
export async function findEntry(id) {
  const website = (await readWebsites()).find((w) => w.id === id);
  const more = (entry) => (entry?.moreImages || []).map((f) => join(MORE_IMAGES, basename(f)));
  if (website) return { kind: 'website', id, entry: website, image: join(SITE_IMAGES, `${id}.png`), more: more(website) };
  if (basename(id) === id && IMAGE_EXT.has(extname(id).toLowerCase()) && existsSync(join(IMAGES, id))) {
    const entry = (await readDesigns())[id] || null;
    return { kind: 'screenshot', id, entry, image: join(IMAGES, id), more: more(entry) };
  }
  throw new UserError("That reference isn't in the library anymore.");
}

// Runs `change` on the stored entry, creating one for an image that has no notes yet.
async function changeEntry(id, change) {
  const { kind } = await findEntry(id);
  if (kind === 'website') return changeWebsites((websites) => change(websites.find((w) => w.id === id), websites));
  return changeDesigns((designs) => {
    designs[id] ||= cleanEntry({ title: 'Untitled' });
    return change(designs[id]);
  });
}

export async function updateEntry(id, input) {
  const changes = cleanEntry(input, { partial: true });
  await changeEntry(id, (entry, websites) => {
    if (websites && changes.url === '') throw new UserError('A website needs its link.');
    if (changes.url && websites?.some((w) => w.id !== id && urlKey(w.url) === urlKey(changes.url))) {
      throw new UserError('Another website in your library already has that link.');
    }
    Object.assign(entry, changes);
    if (!entry.url) delete entry.url;
  });
}

export async function addMoreImages(id, uploads) {
  const { entry } = await findEntry(id);
  const files = await saveMore(entry?.title || id, uploads);
  await changeEntry(id, (e) => {
    e.moreImages = [...new Set([...(e.moreImages || []), ...files])];
  });
}

export async function removeMoreImage(id, file) {
  await changeEntry(id, (entry) => {
    if (!entry.moreImages?.includes(file)) throw new UserError('That screenshot was already removed.');
    entry.moreImages = entry.moreImages.filter((f) => f !== file);
    if (!entry.moreImages.length) delete entry.moreImages;
  });
  await rm(join(MORE_IMAGES, basename(file)), { force: true });
}

export async function replaceWebsiteImage(id, image) {
  const found = await findEntry(id);
  if (found.kind !== 'website') throw new UserError('Only a website screenshot can be replaced.');
  await copyFile(image, found.image);
  await changeWebsites((websites) => {
    websites.find((w) => w.id === id).captured = new Date().toISOString();
  });
}

export async function deleteEntry(id) {
  const { kind, image, more } = await findEntry(id);
  if (kind === 'website') {
    await changeWebsites((websites) => {
      websites.splice(websites.findIndex((w) => w.id === id), 1);
    });
    await rm(image, { force: true });
  } else {
    await rm(image, { force: true });
    await changeDesigns((designs) => {
      delete designs[id];
    });
  }
  for (const file of more) await rm(file, { force: true });
}

// The words already in use, so new entries reuse them instead of inventing near-duplicates.
export async function vocabulary() {
  const all = [...Object.values(await readDesigns()), ...(await readWebsites())];
  const used = (key) => [...new Set(all.flatMap((e) => e[key] || []))].sort();
  return { categories: used('category'), tags: used('tags'), components: used('components'), examples: all.slice(0, 2) };
}

const imagesIn = async (folder) => (await readdir(folder).catch(() => [])).filter((f) => IMAGE_EXT.has(extname(f).toLowerCase()));
export const screenshotFiles = () => imagesIn(IMAGES);

// Everything the gallery needs to draw itself.
export const snapshot = async () => ({
  designs: await readDesigns(), websites: await readWebsites(), shots: await screenshotFiles(), more: await imagesIn(MORE_IMAGES),
});
