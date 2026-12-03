// Share files: a small, read-only snapshot of a collection that can be exchanged between players.
// Imported files are only ever validated and displayed; they are never merged into the collection
// and nothing in them is executed (no HTML, no URLs: photos must be raster data: URLs).
import { liveSightings } from './merge';

export const SHARE_FORMAT = 'autodex-share';
export const SHARE_VERSION = 1;
export const MAX_SHARE_CHARS = 20_000_000;
export const MAX_SHARE_CARS = 6000;
export const MAX_SHARE_PHOTO_CHARS = 400_000;
const MAX_NAME = 40;

const ID = /^[a-z0-9-]{1,80}$/;
const PHOTO = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\u202a-\u202e\u2066-\u2069\ufeff]/g;

function fail(code) {
  throw new Error(code);
}

function date(value) {
  const t = typeof value === 'string' ? Date.parse(value) : NaN;
  if (!Number.isFinite(t)) fail('invalid');
  return new Date(t).toISOString();
}

function cleanName(value) {
  if (typeof value !== 'string') return '';
  return [...value.replace(CONTROL, '').trim()].slice(0, MAX_NAME).join('').trim();
}

// One entry per car (its most recent live sighting). Photos are optional and size-capped; they are
// recompressed by the caller when needed, so a larger one is simply left out.
export function buildShare(state, { carIds, withPhotos = false, name = '', brand = '', onOmitted } = {}) {
  const latest = new Map();
  for (const s of liveSightings(state)) {
    if (carIds && !carIds.has(s.carId)) continue;
    const cur = latest.get(s.carId);
    if (!cur || Date.parse(s.updatedAt) > Date.parse(cur.updatedAt)) latest.set(s.carId, s);
  }
  let omitted = 0;
  const cars = [...latest.values()].map(s => {
    const entry = { carId: s.carId, foundAt: s.createdAt };
    if (withPhotos && typeof s.photo === 'string') {
      if (s.photo.length <= MAX_SHARE_PHOTO_CHARS) entry.photo = s.photo;
      else omitted++;
    }
    return entry;
  });
  if (onOmitted) onOmitted(omitted);
  return { format: SHARE_FORMAT, version: SHARE_VERSION, name: cleanName(name), brand: cleanName(brand), createdAt: new Date().toISOString(), cars };
}

// `text` is the raw file content, `known` the set of car ids of this app version.
export function parseShare(text, known) {
  if (typeof text !== 'string' || text.length > MAX_SHARE_CHARS) fail('too_large');
  let raw;
  try { raw = JSON.parse(text); } catch { fail('invalid'); }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('invalid');
  if (raw.format !== SHARE_FORMAT || raw.version !== SHARE_VERSION) fail('invalid');
  if (!Array.isArray(raw.cars)) fail('invalid');
  if (raw.cars.length > MAX_SHARE_CARS) fail('too_large');
  const seen = new Set();
  const cars = [];
  let unknown = 0;
  for (const c of raw.cars) {
    if (!c || typeof c !== 'object' || Array.isArray(c)) fail('invalid');
    if (typeof c.carId !== 'string' || !ID.test(c.carId) || seen.has(c.carId)) fail('invalid');
    seen.add(c.carId);
    const entry = { carId: c.carId, foundAt: date(c.foundAt) };
    if (c.photo !== undefined) {
      if (typeof c.photo !== 'string' || c.photo.length > MAX_SHARE_PHOTO_CHARS || !PHOTO.test(c.photo)) fail('invalid');
      entry.photo = c.photo;
    }
    if (known.has(entry.carId)) cars.push(entry);
    else unknown++;
  }
  return { name: cleanName(raw.name), brand: cleanName(raw.brand), createdAt: raw.createdAt === undefined ? null : date(raw.createdAt), cars, unknown };
}

// `brandOf(carId)` gives a car's brand; when the file was exported for one brand, "only mine" is
// limited to that brand so the other player's partial file is not read as a missing collection.
export function compareShare(state, share, brandOf) {
  const mine = new Set(liveSightings(state).map(s => s.carId));
  const theirs = new Set(share.cars.map(c => c.carId));
  return {
    common: [...theirs].filter(id => mine.has(id)),
    onlyMine: [...mine].filter(id => !theirs.has(id) && (!share.brand || !brandOf || brandOf(id) === share.brand)),
    onlyTheirs: [...theirs].filter(id => !mine.has(id)),
  };
}

export async function readShareFile(file, known) {
  if (file.size > MAX_SHARE_CHARS) fail('too_large');
  return parseShare(await file.text(), known);
}

export function downloadShare(share) {
  const blob = new Blob([JSON.stringify(share)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `autodex-share-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
