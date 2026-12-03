import { useCallback, useEffect, useMemo, useState } from 'react';

/**
 * Fullscreen for the whole app (so the HUD stays visible). Not available on
 * iPhone Safari, where `supported` is false and the button is hidden;
 * installing to the home screen gives a similar full-screen experience there.
 */
export function useFullscreen() {
  const supported = typeof document !== 'undefined' && !!document.fullscreenEnabled;
  const [active, setActive] = useState(() => typeof document !== 'undefined' && !!document.fullscreenElement);

  useEffect(() => {
    const on = () => setActive(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  const toggle = useCallback(() => {
    if (!supported) return;
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    else void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }, [supported]);

  // Leave fullscreen when the game screen unmounts.
  useEffect(
    () => () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    },
    [],
  );

  return useMemo(() => ({ supported, active, toggle }), [supported, active, toggle]);
}

interface WakeLockSentinelLike {
  release(): Promise<void>;
}

/** Keep the screen awake while `active` (e.g. while a game is running). */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    const wl = (navigator as Navigator & { wakeLock?: { request(type: 'screen'): Promise<WakeLockSentinelLike> } })
      .wakeLock;
    if (!active || !wl) return;
    let sentinel: WakeLockSentinelLike | null = null;
    let cancelled = false;
    wl.request('screen')
      .then((s) => {
        if (cancelled) void s.release().catch(() => {});
        else sentinel = s;
      })
      .catch(() => {
        // Denied (battery saver, unsupported context): play on without it.
      });
    return () => {
      cancelled = true;
      void sentinel?.release().catch(() => {});
    };
  }, [active]);
}
