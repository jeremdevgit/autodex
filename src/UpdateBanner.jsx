import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { isDesktop } from './sync';
import { CHECK_EVERY_MS, FIRST_CHECK_MS, RELEASES_URL, applyProgress, autoCheckEnabled, bannerVisible, progressPercent, runCheck } from './update';

async function pluginCheck() {
  const { check } = await import('@tauri-apps/plugin-updater');
  return check({ timeout: 15000 });
}

async function installKind() {
  try {
    const { invoke } = await import('@tauri-apps/api/core');
    return await invoke('update_install_kind');
  } catch {
    return 'manual';
  }
}

// Owns the update state: first check 10 s after launch (when settings are loaded), then every 24 h.
export function useUpdater(settings, ready) {
  const [available, setAvailable] = useState(null);
  const [dismissed, setDismissed] = useState(null);
  const [phase, setPhase] = useState('idle'); // idle | checking | downloading | installing | error
  const [percent, setPercent] = useState(null);
  const [result, setResult] = useState(''); // 'none' | 'error' after a manual check
  const [kind, setKind] = useState('auto');
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const desktop = isDesktop();

  const check = useCallback(async manual => {
    if (!desktop) return;
    if (manual) { setResult(''); setPhase('checking'); setDismissed(null); }
    const r = await runCheck({ check: pluginCheck, settings: settingsRef.current, manual });
    if (manual) { setPhase('idle'); setResult(r.status === 'available' ? '' : r.status); }
    if (r.status === 'available') setAvailable(r.available);
  }, [desktop]);

  useEffect(() => {
    if (!desktop || !ready) return undefined;
    installKind().then(setKind);
    const first = setTimeout(() => check(false), FIRST_CHECK_MS);
    const every = setInterval(() => check(false), CHECK_EVERY_MS);
    return () => { clearTimeout(first); clearInterval(every); };
  }, [desktop, ready, check]);

  const install = useCallback(async () => {
    if (!available) return;
    let progress = { total: 0, done: 0 };
    setPhase('downloading'); setPercent(null);
    try {
      await available.handle.downloadAndInstall(ev => {
        progress = applyProgress(progress, ev);
        setPercent(progressPercent(progress));
        if (ev.event === 'Finished') setPhase('installing');
      });
      setPhase('installing');
      const { relaunch } = await import('@tauri-apps/plugin-process');
      await relaunch();
    } catch {
      setPhase('error');
    }
  }, [available]);

  const openReleases = useCallback(async () => {
    const { openUrl } = await import('@tauri-apps/plugin-opener');
    await openUrl(RELEASES_URL);
  }, []);

  return {
    desktop, kind, available, phase, percent, result,
    visible: desktop && bannerVisible(available, dismissed),
    enabled: autoCheckEnabled(settings),
    check, install, openReleases,
    later: () => setDismissed(available?.version ?? null),
  };
}

export function UpdateBanner({ t, u }) {
  if (!u.visible) return null;
  const busy = u.phase === 'downloading' || u.phase === 'installing';
  return (
    <aside className="update-banner" role="status">
      <div className="update-text">
        <b>{t('update_available', { v: u.available.version })}</b>
        {u.available.notes && <p className="update-notes">{u.available.notes}</p>}
        {u.phase === 'downloading' && <p className="fine">{u.percent === null ? t('update_downloading_unknown') : t('update_downloading', { p: u.percent })}</p>}
        {u.phase === 'installing' && <p className="fine">{t('update_installing')}</p>}
        {u.phase === 'error' && <p className="fine">{t('update_failed')}</p>}
      </div>
      <div className="update-actions">
        {u.kind === 'auto'
          ? <button className="primary" disabled={busy} onClick={u.install}><Download size={16} />{t('update_install')}</button>
          : <button className="primary" onClick={u.openReleases}><Download size={16} />{t('update_download_page')}</button>}
        <button disabled={busy} onClick={u.later}><X size={16} />{t('update_later')}</button>
      </div>
    </aside>
  );
}
