import { describe, expect, it, vi } from 'vitest';
import { MAX_NOTES, applyProgress, autoCheckEnabled, bannerVisible, notesText, progressPercent, runCheck } from '../src/update.js';
import { KEYS, LANGS, ROWS } from '../src/i18n.js';

const found = { version: '0.3.0', body: 'Nouveautés' };

describe('setting', () => {
  it('is on by default and only off when explicitly disabled', () => {
    expect(autoCheckEnabled(undefined)).toBe(true);
    expect(autoCheckEnabled({})).toBe(true);
    expect(autoCheckEnabled({ autoUpdate: true })).toBe(true);
    expect(autoCheckEnabled({ autoUpdate: false })).toBe(false);
  });
});

describe('runCheck', () => {
  it('does not even contact the server when the setting is off, unless the user asks', async () => {
    const check = vi.fn().mockResolvedValue(found);
    expect(await runCheck({ check, settings: { autoUpdate: false } })).toEqual({ status: 'skipped' });
    expect(check).not.toHaveBeenCalled();
    expect((await runCheck({ check, settings: { autoUpdate: false }, manual: true })).status).toBe('available');
  });
  it('reports an available version with its notes as plain text', async () => {
    const r = await runCheck({ check: async () => found, settings: {} });
    expect(r.status).toBe('available');
    expect(r.available.version).toBe('0.3.0');
    expect(r.available.notes).toBe('Nouveautés');
  });
  it('reports none when up to date and error when the check throws', async () => {
    expect((await runCheck({ check: async () => null, settings: {} })).status).toBe('none');
    expect((await runCheck({ check: async () => { throw new Error('offline'); }, settings: {} })).status).toBe('error');
  });
});

describe('banner', () => {
  it('shows only for an available version that was not dismissed', () => {
    expect(bannerVisible(null, null)).toBe(false);
    expect(bannerVisible({ version: '0.3.0' }, null)).toBe(true);
    expect(bannerVisible({ version: '0.3.0' }, '0.3.0')).toBe(false); // "Later"
    expect(bannerVisible({ version: '0.3.1' }, '0.3.0')).toBe(true); // a newer one comes back
  });
});

describe('notesText', () => {
  it('truncates, strips control characters and keeps markup as inert text', () => {
    const long = 'a'.repeat(MAX_NOTES + 50);
    expect(notesText(long).length).toBe(MAX_NOTES + 1);
    expect(notesText(long).endsWith('…')).toBe(true);
    expect(notesText('x\u0000y\u001b[31m')).toBe('xy[31m');
    expect(notesText('<img src=x onerror=alert(1)>')).toBe('<img src=x onerror=alert(1)>');
    expect(notesText(undefined)).toBe('');
  });
});

describe('progress', () => {
  it('accumulates chunks and handles an unknown size', () => {
    let s = applyProgress({ total: 0, done: 0 }, { event: 'Started', data: { contentLength: 200 } });
    s = applyProgress(s, { event: 'Progress', data: { chunkLength: 50 } });
    expect(progressPercent(s)).toBe(25);
    s = applyProgress(s, { event: 'Progress', data: { chunkLength: 500 } });
    expect(progressPercent(s)).toBe(100);
    expect(progressPercent(applyProgress({ total: 0, done: 0 }, { event: 'Started', data: {} }))).toBeNull();
  });
});

describe('translations', () => {
  it('has all update strings in the 8 languages', () => {
    const keys = KEYS.filter(k => k === 'updates' || k.startsWith('update_'));
    expect(keys.length).toBeGreaterThanOrEqual(13);
    for (const k of keys) {
      expect(ROWS[k]).toHaveLength(LANGS.length);
      ROWS[k].forEach(v => expect(v.trim()).not.toBe(''));
    }
  });
});
