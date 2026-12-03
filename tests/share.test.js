import { describe, expect, it } from 'vitest';
import { buildShare, parseShare, compareShare, readShareFile, SHARE_FORMAT, MAX_SHARE_CHARS, MAX_SHARE_PHOTO_CHARS } from '../src/share.js';

const photo = 'data:image/jpeg;base64,AAAA';
const known = new Set(['car-a', 'car-b', 'car-c']);
const sg = (id, carId, extra = {}) => ({ id, carId, photo, method: 'manual', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z', deleted: false, ...extra });
const state = sightings => ({ format: 'autodex', version: 2, sightings, updatedAt: null });
const parse = (obj, opts) => parseShare(typeof obj === 'string' ? obj : JSON.stringify(obj), known, opts);
const valid = (extra = {}) => ({ format: SHARE_FORMAT, version: 1, name: 'Léa', createdAt: '2026-02-01T00:00:00Z', cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z' }], ...extra });

describe('buildShare', () => {
  it('keeps one entry per car, skips deleted sightings, omits photos by default', () => {
    const s = buildShare(state([sg('1', 'car-a'), sg('2', 'car-a', { updatedAt: '2026-03-01T00:00:00.000Z' }), sg('3', 'car-b', { deleted: true })]), { name: 'Moi' });
    expect(s.cars.map(c => c.carId)).toEqual(['car-a']);
    expect(s.cars[0].photo).toBeUndefined();
  });
  it('restricts to a selection and can include photos', () => {
    const s = buildShare(state([sg('1', 'car-a'), sg('2', 'car-b')]), { carIds: new Set(['car-b']), withPhotos: true });
    expect(s.cars).toHaveLength(1);
    expect(s.cars[0].photo).toBe(photo);
  });
  it('round-trips through parseShare', () => {
    const s = buildShare(state([sg('1', 'car-a'), sg('2', 'car-c')]), { name: 'Zoé', withPhotos: true });
    const p = parse(s);
    expect(p.name).toBe('Zoé');
    expect(p.cars.map(c => c.carId).sort()).toEqual(['car-a', 'car-c']);
  });
});

describe('parseShare', () => {
  it('accepts a valid file', () => expect(parse(valid()).cars).toHaveLength(1));
  it('rejects garbage, wrong format/version, non-objects', () => {
    for (const bad of ['', 'not json', '[]', 'null', '42', JSON.stringify({ ...valid(), format: 'x' }), JSON.stringify({ ...valid(), version: 2 }), JSON.stringify({ ...valid(), cars: 'x' })])
      expect(() => parse(bad)).toThrow();
  });
  it('rejects a state backup (not a share file)', () => {
    expect(() => parse({ format: 'autodex', version: 2, sightings: [] })).toThrow();
  });
  it('rejects oversized input', () => {
    expect(() => parse('x'.repeat(MAX_SHARE_CHARS + 1))).toThrow('too_large');
  });
  it('rejects bad ids, duplicates, bad dates and foreign photos', () => {
    expect(() => parse(valid({ cars: [{ carId: '../x', foundAt: '2026-01-01T00:00:00Z' }] }))).toThrow();
    expect(() => parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z' }, { carId: 'car-a', foundAt: '2026-01-01T00:00:00Z' }] }))).toThrow();
    expect(() => parse(valid({ cars: [{ carId: 'car-a', foundAt: 'nope' }] }))).toThrow();
    expect(() => parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z', photo: 'https://evil.example/a.jpg' }] }))).toThrow();
    expect(() => parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z', photo: 'data:image/svg+xml;base64,AAAA' }] }))).toThrow();
    expect(() => parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z', photo: 'data:text/html;base64,AAAA' }] }))).toThrow();
  });
  it('ignores unknown (newer) cars, counting them', () => {
    const p = parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z' }, { carId: 'future-car-2030', foundAt: '2026-01-01T00:00:00Z' }] }));
    expect(p.cars).toHaveLength(1);
    expect(p.unknown).toBe(1);
  });
  it('limits the number of cars', () => {
    const cars = Array.from({ length: 6001 }, (_, i) => ({ carId: `c${i}`, foundAt: '2026-01-01T00:00:00Z' }));
    expect(() => parse(valid({ cars }))).toThrow('too_large');
  });
  it('sanitises the name: control chars, markup length, Unicode kept', () => {
    expect(parse(valid({ name: '  \u0000Jean‮-Pierre 🚗\n' })).name).toBe('Jean-Pierre 🚗');
    expect(parse(valid({ name: 'x'.repeat(500) })).name).toHaveLength(40);
    expect(parse(valid({ name: 42 })).name).toBe('');
  });
  it('is not affected by prototype pollution keys and strips unknown fields', () => {
    const p = parse('{"format":"autodex-share","version":1,"__proto__":{"polluted":true},"cars":[{"carId":"car-a","foundAt":"2026-01-01T00:00:00Z","__proto__":{"x":1},"extra":"y"}]}');
    expect({}.polluted).toBeUndefined();
    expect(p.polluted).toBeUndefined();
    expect(Object.getPrototypeOf(p)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(p.cars[0])).toBe(Object.prototype);
    expect(p.cars[0].x).toBeUndefined();
    expect(Object.keys(p.cars[0]).sort()).toEqual(['carId', 'foundAt']);
    expect(Object.keys(p).sort()).toEqual(['brand', 'cars', 'createdAt', 'name', 'unknown']);
  });
  it('strips Unicode line separators from the name and keeps a brand', () => {
    expect(parse(valid({ name: 'a\u2028b\u2029c\u200bd' })).name).toBe('abcd');
    expect(parse(valid({ brand: 'Peugeot' })).brand).toBe('Peugeot');
    expect(parse(valid({ brand: 42 })).brand).toBe('');
  });
  it('is bounded to about 20 MB', () => {
    expect(MAX_SHARE_CHARS).toBeLessThanOrEqual(20_000_000);
  });
});

describe('compareShare', () => {
  it('splits cars in common, only mine, only theirs', () => {
    const mine = state([sg('1', 'car-a'), sg('2', 'car-b'), sg('3', 'car-c', { deleted: true })]);
    const theirs = parse(valid({ cars: [{ carId: 'car-a', foundAt: '2026-01-01T00:00:00Z' }, { carId: 'car-c', foundAt: '2026-01-01T00:00:00Z' }] }));
    const r = compareShare(mine, theirs);
    expect(r.common).toEqual(['car-a']);
    expect(r.onlyMine).toEqual(['car-b']);
    expect(r.onlyTheirs).toEqual(['car-c']);
  });
  it('limits "only mine" to the brand of the received file', () => {
    const mine = state([sg('1', 'car-a'), sg('2', 'car-b'), sg('3', 'car-c')]);
    const brandOf = id => (id === 'car-c' ? 'Other' : 'Peugeot');
    const theirs = parse(valid({ brand: 'Peugeot' }));
    expect(compareShare(mine, theirs, brandOf).onlyMine).toEqual(['car-b']);
    expect(compareShare(mine, parse(valid()), brandOf).onlyMine).toEqual(['car-b', 'car-c']);
  });
});

describe('readShareFile', () => {
  it('refuses a file whose size exceeds the limit without reading it', async () => {
    let read = false;
    const file = { size: MAX_SHARE_CHARS + 1, text: async () => { read = true; return ''; } };
    await expect(readShareFile(file, known)).rejects.toThrow('too_large');
    expect(read).toBe(false);
  });
  it('parses a small file', async () => {
    const file = { size: 10, text: async () => JSON.stringify(valid()) };
    expect((await readShareFile(file, known)).cars).toHaveLength(1);
  });
});

describe('buildShare brand and omitted photos', () => {
  it('records the brand and reports photos left out for size', () => {
    const big = 'data:image/jpeg;base64,' + 'A'.repeat(MAX_SHARE_PHOTO_CHARS);
    let omitted = 0;
    const s = buildShare(state([sg('1', 'car-a', { photo: big }), sg('2', 'car-b')]), { withPhotos: true, brand: 'Peugeot', onOmitted: n => { omitted = n; } });
    expect(s.brand).toBe('Peugeot');
    expect(omitted).toBe(1);
    expect(s.cars.find(c => c.carId === 'car-a').photo).toBeUndefined();
    expect(s.cars.find(c => c.carId === 'car-b').photo).toBe(photo);
  });
});
