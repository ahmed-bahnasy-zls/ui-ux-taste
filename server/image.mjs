// Everything that looks at pixels: checking uploads, measuring colors, preparing images for Claude.
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { UserError } from './store.mjs';

const KEEP = { jpeg: '.jpg', webp: '.webp' };
const CONVERT = new Set(['png', 'gif', 'heif', 'avif', 'tiff']);

// Returns the bytes to store. PNG and the rest become WebP: a retina PNG can be
// 10 MB, and Claude can't open AVIF.
export async function prepareUpload(bytes) {
  let format;
  try {
    ({ format } = await sharp(bytes).metadata());
  } catch { /* handled below */ }
  if (!KEEP[format] && !CONVERT.has(format)) throw new UserError("That file isn't an image this can read. Use PNG, JPG, WebP, AVIF or GIF.");
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (KEEP[format]) return { bytes, ext: KEEP[format], hash };
  const webp = await sharp(bytes).resize({ width: 3200, withoutEnlargement: true }).webp({ quality: 90 }).toBuffer();
  return { bytes: webp, ext: '.webp', hash };
}

export const writePng = (bytes, file) => sharp(bytes).png().toFile(file).catch(() => {
  throw new UserError("That file isn't an image this can read. Use PNG, JPG, WebP, AVIF or GIF.");
});

const hex = (rgb) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const saturation = ([r, g, b]) => (Math.max(r, g, b) - Math.min(r, g, b)) / 255;

// The colors actually in the images, most common first, plus small but vivid accents.
export async function measureColors(images) {
  const buckets = new Map();
  let total = 0;
  for (const image of images) {
    const { data, info } = await sharp(image).flatten({ background: 'white' }).toColourspace('srgb')
      .resize({ width: 320, height: 960, fit: 'inside', kernel: 'nearest', withoutEnlargement: true })
      .raw().toBuffer({ resolveWithObject: true });
    total += data.length / info.channels;
    for (let i = 0; i < data.length; i += info.channels) {
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const key = rgb.map((v) => v >> 3).join();
      const b = buckets.get(key) || { n: 0, exact: new Map() };
      b.n += 1;
      const exact = hex(rgb);
      b.exact.set(exact, (b.exact.get(exact) || 0) + 1);
      buckets.set(key, b);
    }
  }
  const colors = [];
  for (const b of [...buckets.values()].sort((x, y) => y.n - x.n)) {
    // The most common exact value, so flat UI colors come out as the real hex.
    const value = [...b.exact].sort((x, y) => y[1] - x[1])[0][0];
    const rgb = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
    const near = colors.find((c) => distance(c.rgb, rgb) < 26);
    if (near) near.share += b.n / total;
    else colors.push({ hex: value, rgb, share: b.n / total });
  }
  const common = colors.sort((a, b) => b.share - a.share).slice(0, 10);
  const vivid = colors.filter((c) => !common.includes(c) && c.share > 0.0004 && saturation(c.rgb) > 0.45)
    .sort((a, b) => b.share * saturation(b.rgb) - a.share * saturation(a.rgb)).slice(0, 5);
  return [...common, ...vivid].map(({ hex: value, share }) => ({ hex: value, share }));
}

const jpeg = (img) => img.flatten({ background: 'white' })
  .resize({ width: 1500, height: 1500, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();

// Claude sees every image whole (up to eight). A single very tall page also gets three
// readable sections, because shrinking it to fit makes its text unreadable.
export async function viewsForClaude(images) {
  const views = await Promise.all(images.slice(0, 8).map((image) => jpeg(sharp(image))));
  const { width, height } = await sharp(images[0]).metadata();
  if (images.length === 1 && height / width > 2.2) {
    const section = Math.min(height, Math.round(width * 1.25));
    for (const at of [0, 0.45, 1]) {
      views.push(await jpeg(sharp(images[0]).extract({ left: 0, top: Math.round((height - section) * at), width, height: section })));
    }
  }
  return views;
}
