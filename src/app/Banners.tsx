import { t } from './strings';
import { useOnline } from '../pwa/useOnline';
import { useServiceWorker } from '../pwa/useServiceWorker';

export function Banners() {
  const online = useOnline();
  const sw = useServiceWorker();
  return (
    <div className="banners" aria-live="polite">
      {!online && <div className="banner banner-info">{t.offline}</div>}
      {sw.needRefresh && (
        <div className="banner banner-accent" role="status">
          <span>{t.updateAvailable}</span>
          <span className="banner-actions">
            <button type="button" className="btn btn-accent" onClick={sw.applyUpdate}>
              {t.reload}
            </button>
            <button type="button" className="btn btn-ghost" onClick={sw.dismissRefresh}>
              {t.later}
            </button>
          </span>
        </div>
      )}
      {sw.offlineReady && (
        <div className="banner banner-info" role="status">
          <span>{t.offlineReady}</span>
          <button type="button" className="btn btn-ghost" onClick={sw.dismissOfflineReady}>
            {t.dismiss}
          </button>
        </div>
      )}
    </div>
  );
}
