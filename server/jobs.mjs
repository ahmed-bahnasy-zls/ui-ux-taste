// Adding a reference takes a few steps, so each one runs as a job the gallery can watch.
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { capture } from './capture.mjs';
import { basicPalette, describe, findSpec, pageTitle } from './describe.mjs';
import {
  UserError, addScreenshots, addWebsite, findDuplicate, findEntry, findWebsiteByUrl,
  normalizeUrl, replaceWebsiteImage, updateEntry,
} from './store.mjs';

const AT_ONCE = 3;
const SHOW_DONE = 30000;
const message = (error) => (error instanceof UserError ? error.message : `Something went wrong: ${error.message}`);

// Notes are worth having but not worth losing a reference over: if Claude can't
// write them, save what we know and say so.
async function notesFor({ images, url, title, step }) {
  step('Writing notes');
  const [described, library] = await Promise.all([
    (async () => describe({ images, url, pageTitle: url ? await pageTitle(url) : '' }))().catch((error) => ({ error })),
    url ? findSpec(url) : undefined,
  ]);
  if (described.error) {
    const entry = { title, category: 'Uncategorized', palette: await basicPalette(images) };
    return { entry: { ...entry, library }, warning: `Saved without notes. ${message(described.error)} Open it and choose Write notes to try again.` };
  }
  return { ...described, entry: { ...described.entry, library } };
}

async function withTemp(work) {
  const dir = await mkdtemp(join(tmpdir(), 'taste-add-'));
  try {
    return await work(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
async function writeTemp(dir, uploads) {
  const files = uploads.map((u, i) => join(dir, `upload-${i}${u.ext}`));
  await Promise.all(uploads.map((u, i) => writeFile(files[i], u.bytes)));
  return files;
}

// One reference: a link, one or more screenshots, or both.
export async function addReference({ url: link, uploads = [], name = '' }, step = () => {}) {
  const url = link ? normalizeUrl(link) : '';
  if (!url && !uploads.length) throw new UserError('Paste a website link or choose a screenshot first.');
  if (url) {
    const existing = await findWebsiteByUrl(url);
    if (existing) throw Object.assign(new UserError(`${existing.title} is already in your library.`), { entryId: existing.id });
  }
  for (const upload of uploads) {
    const id = await findDuplicate(upload.hash);
    if (id) throw Object.assign(new UserError('That screenshot is already in your library.'), { entryId: id });
  }
  return withTemp(async (dir) => {
    const extras = await writeTemp(dir, uploads);
    if (!url) {
      const { entry, warning } = await notesFor({ images: extras, title: name || 'Untitled', step });
      step('Saving');
      return { id: await addScreenshots({ uploads, name, entry }), warning };
    }
    step('Taking a screenshot');
    const shot = join(dir, 'site.png');
    await capture(url, shot);
    const host = new URL(url).hostname.replace(/^www\./, '');
    const { entry, warning, usable, problem } = await notesFor({ images: [shot, ...extras], url, title: host, step });
    // With screenshots of your own there is still something to learn from.
    if (usable === false && !extras.length) {
      throw new UserError(`${host} showed ${problem || 'nothing useful'} instead of its design. Add it again with your own screenshots attached.`);
    }
    step('Saving');
    return { id: await addWebsite({ url, image: shot, uploads, entry }), warning };
  });
}

export async function rewriteNotes(id, step = () => {}) {
  const { kind, entry, image, more } = await findEntry(id);
  step('Writing notes');
  const url = entry?.url;
  const { entry: notes } = await describe({ images: [image, ...more], url, pageTitle: url ? await pageTitle(url) : '' });
  if (kind === 'website') delete notes.title;
  await updateEntry(id, notes);
  return { id };
}

export async function retakeScreenshot(id, step = () => {}) {
  const { entry } = await findEntry(id);
  step('Taking a screenshot');
  await withTemp(async (dir) => {
    const shot = join(dir, 'site.png');
    await capture(entry.url, shot);
    await replaceWebsiteImage(id, shot);
  });
  return { id };
}

export function createJobs(onChange) {
  const jobs = [];
  const visible = () => jobs.map(({ run, ...job }) => job);
  const drop = (id) => {
    const at = jobs.findIndex((j) => j.id === id);
    if (at >= 0) jobs.splice(at, 1);
    onChange();
  };
  async function start(job) {
    Object.assign(job, { status: 'running', error: undefined, existingId: undefined });
    onChange();
    try {
      const { id, warning } = await job.run((step) => { job.step = step; onChange(); });
      if (warning) Object.assign(job, { status: 'warning', error: warning, existingId: id });
      else if (job.entryId) jobs.splice(jobs.indexOf(job), 1);
      else {
        Object.assign(job, { status: 'done', existingId: id, title: (await findEntry(id)).entry.title });
        setTimeout(drop, SHOW_DONE, job.id).unref();
      }
    } catch (error) {
      if (!(error instanceof UserError)) console.error(error);
      Object.assign(job, { status: 'failed', error: message(error), existingId: error.entryId });
    }
    onChange();
    next();
  }
  function next() {
    while (jobs.filter((j) => j.status === 'running').length < AT_ONCE) {
      const job = jobs.find((j) => j.status === 'waiting');
      if (!job) return;
      start(job);
    }
  }
  return {
    list: visible,
    add(details, run) {
      if (details.entryId && jobs.some((j) => j.entryId === details.entryId && ['waiting', 'running'].includes(j.status))) {
        throw new UserError('Still working on that reference. Try again in a moment.');
      }
      // Trying the same thing again replaces its earlier result.
      for (const old of jobs.filter((j) => j.label === details.label && !['waiting', 'running'].includes(j.status))) drop(old.id);
      const job = { id: randomUUID(), status: 'waiting', step: 'Waiting', ...details, run };
      jobs.unshift(job);
      onChange();
      next();
      return job.id;
    },
    retry(id) {
      const job = jobs.find((j) => j.id === id && j.status === 'failed');
      if (!job) throw new UserError("That's no longer in the list.");
      job.status = 'waiting';
      job.step = 'Waiting';
      next();
    },
    dismiss(id) {
      const job = jobs.find((j) => j.id === id);
      if (job && ['waiting', 'running'].includes(job.status)) throw new UserError('Wait for it to finish first.');
      drop(id);
    },
    clearFor(entryId) {
      for (const job of jobs.filter((j) => (j.entryId === entryId || j.existingId === entryId) && !['waiting', 'running'].includes(j.status))) drop(job.id);
    },
  };
}
