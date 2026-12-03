import { useState } from 'react';
import { clearAll, isPersistent } from '../storage/safeStorage';
import { DEFAULT_PREFERENCES } from '../storage/preferences';
import { canVibrate } from '../games/shared/sound';
import { usePreferences } from './preferences';
import { href } from './router';
import { t } from './strings';

export function Settings() {
  const { prefs, update } = usePreferences();
  const [confirming, setConfirming] = useState(false);
  const [cleared, setCleared] = useState(false);

  return (
    <main id="main" className="page">
      <h1>{t.settings}</h1>

      {!isPersistent() && <p className="notice">{t.storageUnavailable}</p>}

      <form className="settings" onSubmit={(e) => e.preventDefault()}>
        <label className="setting">
          <span>
            <strong>Sound effects</strong>
            <span className="muted small">Short synthesized beeps during play.</span>
          </span>
          <input type="checkbox" checked={prefs.sound} onChange={(e) => update({ sound: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>Motion</strong>
            <span className="muted small">Reduce interface animations.</span>
          </span>
          <select
            value={prefs.motion}
            onChange={(e) => update({ motion: e.target.value as typeof prefs.motion })}
          >
            <option value="system">Follow system</option>
            <option value="reduced">Reduced</option>
            <option value="full">Full</option>
          </select>
        </label>

        {canVibrate() && (
          <label className="setting">
            <span>
              <strong>Vibration</strong>
              <span className="muted small">Short buzzes when you score, lose a life or finish.</span>
            </span>
            <input
              type="checkbox"
              checked={prefs.vibration}
              onChange={(e) => update({ vibration: e.target.checked })}
            />
          </label>
        )}

        <label className="setting">
          <span>
            <strong>On-screen arrow pad</strong>
            <span className="muted small">Arrow buttons for Snake and Tile Fuse on touch screens. Swiping always works.</span>
          </span>
          <input type="checkbox" checked={prefs.showDpad} onChange={(e) => update({ showDpad: e.target.checked })} />
        </label>

        <label className="setting">
          <span>
            <strong>Show controls help</strong>
            <span className="muted small">Display the controls hint beneath each game.</span>
          </span>
          <input
            type="checkbox"
            checked={prefs.showControlsHelp}
            onChange={(e) => update({ showControlsHelp: e.target.checked })}
          />
        </label>
      </form>

      <section className="danger-zone" aria-labelledby="data-h">
        <h2 id="data-h">Your data</h2>
        <p className="muted">
          Best scores, recently played games and these settings are stored only on this device. Clearing your browser
          data will also remove them.
        </p>
        {cleared ? (
          <p role="status">Local data cleared.</p>
        ) : confirming ? (
          <div className="row">
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                clearAll();
                update(DEFAULT_PREFERENCES);
                setConfirming(false);
                setCleared(true);
              }}
            >
              Yes, delete scores &amp; settings
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirming(false)}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={() => setConfirming(true)}>
            Clear local data…
          </button>
        )}
      </section>

      <p>
        <a href={href.home()}>← {t.backToHome}</a>
      </p>
    </main>
  );
}
