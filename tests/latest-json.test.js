import { describe, expect, it } from 'vitest';
import { buildLatest } from '../scripts/make-latest-json.mjs';

const names = [
  'AutoDex_0.3.0_x64-setup.exe', 'AutoDex_0.3.0_x64-setup.exe.sig',
  'AutoDex_0.3.0_universal.app.tar.gz', 'AutoDex_0.3.0_universal.app.tar.gz.sig',
  'AutoDex_0.3.0_amd64.AppImage', 'AutoDex_0.3.0_amd64.AppImage.sig',
  'AutoDex_0.3.0_amd64.deb', 'AutoDex_0.3.0_universal.dmg',
];
const readSig = n => `sig-of-${n}\n`;
const build = (extra = {}) => buildLatest({ names, readSig, repo: 'jeremdevgit/autodex', tag: 'v0.3.0', notes: 'N', date: new Date('2026-12-11T00:00:00Z'), ...extra });

describe('buildLatest', () => {
  it('lists every platform with its signature and release URL', () => {
    const j = build();
    expect(j.version).toBe('0.3.0');
    expect(j.pub_date).toBe('2026-12-11T00:00:00.000Z');
    expect(Object.keys(j.platforms).sort()).toEqual(['darwin-aarch64', 'darwin-x86_64', 'linux-x86_64', 'windows-x86_64']);
    expect(j.platforms['windows-x86_64']).toEqual({
      signature: 'sig-of-AutoDex_0.3.0_x64-setup.exe.sig',
      url: 'https://github.com/jeremdevgit/autodex/releases/download/v0.3.0/AutoDex_0.3.0_x64-setup.exe',
    });
    expect(j.platforms['darwin-x86_64']).toEqual(j.platforms['darwin-aarch64']);
  });
  it('accepts pre-release tags', () => {
    expect(build({ tag: 'v0.3.1-beta.1' }).version).toBe('0.3.1-beta.1');
  });
  it('announces the given app version when the tag carries a pre-release suffix', () => {
    const j = build({ tag: 'v0.3.2-beta.1', version: '0.3.2' });
    expect(j.version).toBe('0.3.2');
    expect(j.platforms['linux-x86_64'].url).toContain('/download/v0.3.2-beta.1/');
  });
  it('fails when a signature or an artifact is missing, or the tag is odd', () => {
    expect(() => build({ names: names.filter(n => n !== 'AutoDex_0.3.0_amd64.AppImage.sig') })).toThrow(/missing signature/);
    expect(() => build({ names: names.filter(n => !n.includes('app.tar.gz')) })).toThrow(/exactly one/);
    expect(() => build({ tag: 'latest' })).toThrow(/invalid tag/);
  });
});
