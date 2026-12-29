// What's different from the live site, and sending it there. The live gallery is
// rebuilt from GitHub, so publishing is a commit of the library followed by a push.
import { execFile } from 'node:child_process';
import { readDesigns, readWebsites, REPO, screenshotFiles, UserError } from './store.mjs';

const PATHS = ['images', 'src/data/designs.json', 'src/data/websites.json'];
const LIVE = 'origin/main';
const env = { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' };

const git = (...args) => new Promise((resolve, reject) => {
  execFile('git', args, { cwd: REPO, env, maxBuffer: 32e6, timeout: 90000 }, (error, stdout, stderr) => {
    if (error) reject(new UserError(`Git said: ${(stderr || error.message).trim().split('\n').filter((l) => !l.startsWith('hint:')).slice(-3).join(' ').slice(0, 240)}`));
    else resolve(stdout);
  });
});

const toMap = (designs, websites, files) => {
  const map = new Map(files.map((f) => [f, { title: 'Untitled' }]));
  for (const [id, e] of Object.entries(designs)) if (map.has(id)) map.set(id, e);
  for (const e of websites) map.set(e.id, e);
  return map;
};

async function liveMap() {
  const show = async (file, fallback) => JSON.parse(await git('show', `${LIVE}:${file}`).catch(() => fallback));
  const [designs, websites, tree] = await Promise.all([
    show('src/data/designs.json', 'null'), show('src/data/websites.json', 'null'),
    git('ls-tree', '--name-only', LIVE, 'images/').catch(() => ''),
  ]);
  if (!designs || !websites) return null;
  return toMap(designs, websites, tree.split('\n').filter((f) => /\.\w+$/.test(f)).map((f) => f.slice('images/'.length)));
}

// Counts references, not files: { added: [titles], updated: [titles], removed: [titles] }.
export async function changes() {
  const live = await liveMap();
  const diff = { added: [], updated: [], removed: [] };
  if (!live) return diff;
  const now = toMap(await readDesigns(), await readWebsites(), await screenshotFiles());
  for (const [id, e] of now) {
    if (!live.has(id)) diff.added.push(e.title);
    else if (JSON.stringify(live.get(id)) !== JSON.stringify(e)) diff.updated.push(e.title);
  }
  for (const [id, e] of live) if (!now.has(id)) diff.removed.push(e.title);
  return diff;
}

const names = (titles) => (titles.length > 3 ? `${titles.slice(0, 3).join(', ')} and ${titles.length - 3} more` : titles.join(', '));

export async function publish() {
  const branch = (await git('rev-parse', '--abbrev-ref', 'HEAD')).trim();
  if (branch !== 'main') throw new UserError(`The live site is built from main, and this folder is on ${branch}. Switch to main first.`);
  const { added, updated, removed } = await changes();
  const parts = [added.length && `add ${names(added)}`, updated.length && `update ${names(updated)}`, removed.length && `remove ${names(removed)}`].filter(Boolean);
  if ((await git('status', '--porcelain', '--', ...PATHS)).trim()) {
    const subject = parts.join('; ') || 'update the library';
    await git('add', '-A', '--', ...PATHS);
    // Only the library: anything else you have in progress stays uncommitted.
    await git('commit', '-m', subject[0].toUpperCase() + subject.slice(1), '--', ...PATHS);
  }
  await git('push', 'origin', 'main').catch((error) => {
    if (/rejected|fetch first|non-fast-forward/i.test(error.message)) {
      throw new UserError('GitHub has changes this folder does not. Run git pull --rebase here, then publish again.');
    }
    throw error;
  });
}
