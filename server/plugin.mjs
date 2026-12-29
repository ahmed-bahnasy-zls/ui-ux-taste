// The gallery's local API, available only under `npm run dev`. The published site is
// static and has none of this. It writes to this folder, so it answers only pages
// served by this same dev server.
import { changes, publish } from './publish.mjs';
import { prepareUpload, writePng } from './image.mjs';
import { addReference, createJobs, retakeScreenshot, rewriteNotes } from './jobs.mjs';
import { UserError, addMoreImages, deleteEntry, findEntry, normalizeUrl, removeMoreImage, replaceWebsiteImage, snapshot, updateEntry, IMAGES, DATA } from './store.mjs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = '/api/taste';
const MAX_UPLOAD = 200e6;
const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]']);

function allowed(req) {
  const host = req.headers.host || '';
  if (!LOCAL.has(host.replace(/:\d+$/, ''))) return false;
  if (req.method === 'GET') return true;
  // Another website can't send this header without permission it will never get.
  return req.headers['x-taste'] === '1' && (!req.headers.origin || req.headers.origin === `http://${host}`);
}

async function readBody(req) {
  if (Number(req.headers['content-length'] || 0) > MAX_UPLOAD) throw new UserError('Those files are too large. Add fewer at a time.');
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_UPLOAD) throw new UserError('Those files are too large. Add fewer at a time.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
const readJson = async (req) => JSON.parse((await readBody(req)).toString('utf8') || '{}');
const readForm = async (req) => new Request('http://localhost', { method: 'POST', headers: { 'content-type': req.headers['content-type'] }, body: await readBody(req) }).formData();
const readFiles = async (form) => Promise.all(form.getAll('files').map(async (file) => {
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    return { ...(await prepareUpload(bytes)), name: file.name.replace(/\.\w+$/, '') };
  } catch (error) {
    throw error instanceof UserError ? new UserError(`${file.name}: ${error.message}`) : error;
  }
}));

export default function tasteLibrary() {
  let announce = () => {};
  return {
    name: 'taste-library',
    apply: 'serve',
    // Vite would reload the page when an image or a data file changes, losing whatever
    // is being typed. The page gets the new library as a message instead.
    hotUpdate: {
      order: 'post',
      handler({ file, modules }) {
        if (!file.startsWith(IMAGES) && !Object.values(DATA).includes(file)) return undefined;
        for (const module of modules) this.environment.moduleGraph.invalidateModule(module);
        announce();
        return [];
      },
    },
    configureServer(server) {
      let timer;
      const state = async () => ({ library: await snapshot(), jobs: jobs.list(), changes: await changes() });
      announce = () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          // A data file someone is halfway through editing can be unreadable for a moment.
          state().then((data) => server.ws.send({ type: 'custom', event: 'taste:state', data }), (error) => console.error(error.message));
        }, 60);
      };
      const jobs = createJobs(() => announce());

      const routes = [
        ['GET', /^\/state$/, () => state()],
        ['POST', /^\/references$/, async (req) => {
          const form = await readForm(req);
          const link = String(form.get('url') || '').trim();
          const url = link && normalizeUrl(link);
          const uploads = await readFiles(form);
          const count = uploads.length;
          const name = uploads[0]?.name || '';
          const label = url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') || (count > 1 ? `${count} screenshots` : name);
          jobs.add({ label, count }, (step) => addReference({ url, uploads, name }, step));
        }],
        ['POST', /^\/jobs\/([^/]+)\/retry$/, (req, id) => jobs.retry(id)],
        ['DELETE', /^\/jobs\/([^/]+)$/, (req, id) => jobs.dismiss(id)],
        ['PUT', /^\/references\/([^/]+)$/, async (req, id) => updateEntry(id, await readJson(req))],
        ['DELETE', /^\/references\/([^/]+)$/, async (req, id) => { await deleteEntry(id); jobs.clearFor(id); }],
        ['POST', /^\/references\/([^/]+)\/notes$/, async (req, id) => {
          const { entry } = await findEntry(id);
          jobs.clearFor(id);
          jobs.add({ label: entry?.title || id, entryId: id }, (step) => rewriteNotes(id, step));
        }],
        ['POST', /^\/references\/([^/]+)\/retake$/, async (req, id) => {
          const { kind, entry } = await findEntry(id);
          if (kind !== 'website') throw new UserError('Only a website screenshot can be retaken.');
          jobs.clearFor(id);
          jobs.add({ label: entry.title, entryId: id }, (step) => retakeScreenshot(id, step));
        }],
        ['POST', /^\/references\/([^/]+)\/images$/, async (req, id) => addMoreImages(id, await readFiles(await readForm(req)))],
        ['DELETE', /^\/references\/([^/]+)\/images\/([^/]+)$/, (req, id, file) => removeMoreImage(id, file)],
        ['PUT', /^\/references\/([^/]+)\/cover$/, async (req, id) => {
          const [upload] = await readFiles(await readForm(req));
          if (!upload) throw new UserError('Choose an image first.');
          const dir = await mkdtemp(join(tmpdir(), 'taste-cover-'));
          try {
            await writePng(upload.bytes, join(dir, 'cover.png'));
            await replaceWebsiteImage(id, join(dir, 'cover.png'));
          } finally {
            await rm(dir, { recursive: true, force: true });
          }
        }],
        ['POST', /^\/publish$/, () => publish()],
      ];

      server.middlewares.use(BASE, async (req, res) => {
        const reply = (status, body) => {
          res.statusCode = status;
          res.setHeader('content-type', 'application/json');
          res.end(JSON.stringify(body ?? {}));
        };
        if (!allowed(req)) return reply(403, { error: 'This only works from the gallery on this computer.' });
        const path = req.url.split('?')[0];
        for (const [method, pattern, handle] of routes) {
          const match = req.method === method && path.match(pattern);
          if (!match) continue;
          try {
            const body = await handle(req, ...match.slice(1).map(decodeURIComponent));
            if (method !== 'GET') announce();
            return reply(200, body);
          } catch (error) {
            if (!(error instanceof UserError)) console.error(error);
            return reply(error instanceof UserError ? 400 : 500, { error: error instanceof UserError ? error.message : `Something went wrong: ${error.message}` });
          }
        }
        return reply(404, { error: 'Not found.' });
      });
    },
  };
}
