import designs from './designs.json';
import websites from './websites.json';

// Every image in /images (top level) is a reference, described in designs.json.
// images/websites holds one screenshot per website, images/more any further ones.
const byName = (files) => Object.fromEntries(Object.entries(files).map(([path, url]) => [path.split('/').pop(), url]));
const shots = byName(import.meta.glob('../../images/*.{jpg,jpeg,png,webp,avif,gif}', { eager: true, query: '?url', import: 'default' }));
const siteShots = byName(import.meta.glob('../../images/websites/*.png', { eager: true, query: '?url', import: 'default' }));
const moreShots = byName(import.meta.glob('../../images/more/*.{jpg,jpeg,png,webp,avif,gif}', { eager: true, query: '?url', import: 'default' }));

const EMPTY = { title: 'Untitled', category: 'Uncategorized', tags: [], components: [], palette: [], type: '', notes: '', steal: [] };

function toItem(id, kind, entry, image, file, more) {
  return {
    ...EMPTY, ...entry, id, kind, image: image || null, file: `images/${file}`,
    more: (entry.moreImages || []).filter((name) => more[name]).map((name) => ({ name, url: more[name], file: `images/more/${name}` })),
  };
}

const byUse = (items, key) => {
  const counts = new Map();
  for (const value of items.flatMap((i) => i[key])) counts.set(value, (counts.get(value) || 0) + 1);
  return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b));
};

// Turns the two data files and the image addresses into what the gallery shows.
export function buildLibrary({ designs: notes, websites: sites, shots: images, siteShots: siteImages, moreShots: more }) {
  // Skip macOS-style duplicates like "name (1).jpg" when the original exists.
  const isDuplicate = (n) => {
    const m = n.match(/^(.*) \(\d+\)(\.\w+)$/);
    return m && m[1] + m[2] in images;
  };
  const items = [
    ...Object.keys(images).filter((n) => !isDuplicate(n)).map((n) => toItem(n, 'screenshot', notes[n] || {}, images[n], n, more)),
    ...sites.map((w) => toItem(w.id, 'website', w, siteImages[`${w.id}.png`], `websites/${w.id}.png`, more)),
    // Newest first; the original collection has no dates and keeps its order after them.
  ].sort((a, b) => (b.added || '').localeCompare(a.added || ''));
  return { items, tags: byUse(items, 'tags'), categories: byUse(items, 'category') };
}

export const library = buildLibrary({ designs, websites, shots, siteShots, moreShots });

// The same library as the local server sees it right now (see server/plugin.mjs).
export function libraryFromServer({ designs: notes, websites: sites, shots: images, more }) {
  const urls = (names, folder) => Object.fromEntries(names.map((n) => [n, `${folder}${encodeURIComponent(n)}`]));
  return buildLibrary({
    designs: notes,
    websites: sites,
    shots: urls(images, '/images/'),
    moreShots: urls(more, '/images/more/'),
    // A retaken screenshot keeps its file name, so the date tells the browser it's a new one.
    siteShots: Object.fromEntries(sites.map((w) => [`${w.id}.png`, `/images/websites/${w.id}.png?v=${Date.parse(w.captured) || 0}`])),
  });
}
