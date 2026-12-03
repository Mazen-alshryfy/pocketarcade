import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

/**
 * Registers the service worker. When a new version has been downloaded the
 * user is asked before it activates, so a running game is never interrupted.
 */
export function useServiceWorker() {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [update, setUpdate] = useState<(() => Promise<void>) | null>(null);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const updateSW = registerSW({
      // Register now: this runs inside a React effect, which can fire after the
      // window "load" event that registerSW would otherwise wait for.
      immediate: true,
      onNeedRefresh: () => setNeedRefresh(true),
      onOfflineReady: () => setOfflineReady(true),
      onRegisteredSW(_url, registration) {
        // Check for updates hourly while the app stays open.
        if (registration) setInterval(() => void registration.update(), 60 * 60 * 1000);
      },
    });
    setUpdate(() => () => updateSW(true));
  }, []);

  // The "ready offline" message is informational; hide it after a few seconds.
  useEffect(() => {
    if (!offlineReady) return;
    const id = setTimeout(() => setOfflineReady(false), 6000);
    return () => clearTimeout(id);
  }, [offlineReady]);

  return {
    needRefresh,
    offlineReady,
    dismissOfflineReady: () => setOfflineReady(false),
    dismissRefresh: () => setNeedRefresh(false),
    applyUpdate: () => void update?.(),
  };
}
