import { designs } from './designs.js';
import { websites } from './websites.js';

// Every image in /images (top level) becomes a card automatically.
const shots = import.meta.glob('../../images/*.{jpg,jpeg,png,webp,avif,gif}', {
  eager: true, query: '?url', import: 'default',
});
const siteShots = import.meta.glob('../../images/websites/*.png', {
  eager: true, query: '?url', import: 'default',
});

const fileName = (p) => p.split('/').pop();
// Skip macOS-style duplicates like "name (1).jpg" when the original exists.
const names = new Set(Object.keys(shots).map(fileName));
const isDuplicate = (n) => {
  const m = n.match(/^(.*) \(\d+\)(\.\w+)$/);
  return m && names.has(m[1] + m[2]);
};

const screenshotItems = Object.entries(shots)
  .filter(([p]) => !isDuplicate(fileName(p)))
  .map(([p, url]) => {
    const file = fileName(p);
    const meta = designs[file] || {
      title: 'Untitled', category: 'Uncategorized', tags: [], components: [], palette: [],
      notes: 'No notes yet. Add an entry for this file in src/data/designs.js.', steal: [],
    };
    return { id: file, kind: 'screenshot', image: url, file: `images/${file}`, ...meta };
  });

const websiteItems = websites.map((s) => ({
  ...s,
  kind: 'website',
  image: siteShots[`../../images/websites/${s.id}.png`] || null,
  file: `images/websites/${s.id}.png`,
}));

export const items = [...screenshotItems, ...websiteItems];

// Tags sorted by how often they are used, most common first.
const tagCounts = items.flatMap((i) => i.tags).reduce((m, t) => m.set(t, (m.get(t) || 0) + 1), new Map());
export const allTags = [...tagCounts.keys()].sort((a, b) => tagCounts.get(b) - tagCounts.get(a) || a.localeCompare(b));
export const allCategories = [...new Set(items.map((i) => i.category))].sort();
