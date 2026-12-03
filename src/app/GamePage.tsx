import { useCallback, useEffect, useRef, useState } from 'react';
import type { Direction, Game, InputAction } from '../games/shared/contract';
import { bindPointer, keyToAction } from '../games/shared/input';
import { getGame, type GameMeta } from '../registry';
import { markPlayed } from '../storage/recent';
import { getBestScore, submitScore } from '../storage/scores';
import { usePreferences } from './preferences';
import { href } from './router';
import { t } from './strings';

type Status = 'loading' | 'error' | 'ready' | 'running' | 'paused' | 'over';

export function GamePage({ gameId }: { gameId: string }) {
  const meta = getGame(gameId);
  if (!meta) {
    return (
      <main id="main" className="page">
        <h1>{t.notFound}</h1>
        <a className="btn btn-accent" href={href.home()}>
          {t.backToHome}
        </a>
      </main>
    );
  }
  return <GameHost meta={meta} />;
}

const isInteractive = (el: EventTarget | null) =>
  el instanceof HTMLElement && !!el.closest('button, a, input, select, textarea');

function GameHost({ meta }: { meta: GameMeta }) {
  const { prefs, reducedMotion } = usePreferences();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Game | null>(null);
  const statusRef = useRef<Status>('loading');
  const settingsRef = useRef({ sound: prefs.sound, reducedMotion });

  const [status, setStatusState] = useState<Status>('loading');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getBestScore(meta.id));
  const [hudStatus, setHudStatus] = useState('');
  const [newBest, setNewBest] = useState(false);

  const setStatus = useCallback((s: Status) => {
    statusRef.current = s;
    setStatusState(s);
  }, []);

  // Keep the live settings object in sync so games read current values.
  useEffect(() => {
    settingsRef.current.sound = prefs.sound;
    settingsRef.current.reducedMotion = reducedMotion;
  }, [prefs.sound, reducedMotion]);

  // ---- Lifecycle actions -------------------------------------------------
  const start = useCallback(() => {
    if (statusRef.current !== 'ready') return;
    gameRef.current?.start();
    setStatus('running');
  }, [setStatus]);

  const pause = useCallback(() => {
    if (statusRef.current !== 'running') return;
    gameRef.current?.pause();
    setStatus('paused');
  }, [setStatus]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'paused') return;
    gameRef.current?.resume();
    setStatus('running');
    canvasRef.current?.focus();
  }, [setStatus]);

  const restart = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    g.reset();
    setNewBest(false);
    g.start();
    setStatus('running');
    canvasRef.current?.focus();
  }, [setStatus]);

  // ---- Load and mount the game ------------------------------------------
  useEffect(() => {
    let disposed = false;
    const canvas = canvasRef.current!;
    setStatus('loading');
    markPlayed(meta.id);

    meta
      .load()
      .then((mod) => {
        if (disposed) return;
        sizeCanvas();
        gameRef.current = mod.default({
          canvas,
          settings: settingsRef.current,
          onScore: setScore,
          onStatus: setHudStatus,
          onGameOver(finalScore) {
            setScore(finalScore);
            const isBest = finalScore > 0 && submitScore(meta.id, finalScore);
            setNewBest(isBest);
            setBest(getBestScore(meta.id));
            setStatus('over');
          },
        });
        setStatus('ready');
      })
      .catch(() => !disposed && setStatus('error'));

    return () => {
      disposed = true;
      gameRef.current?.dispose();
      gameRef.current = null;
    };
    // sizeCanvas is stable for a given meta
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta, setStatus]);

  // ---- Canvas sizing: fit the stage while preserving aspect ratio --------
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;
    const { width: sw, height: sh } = stage.getBoundingClientRect();
    if (sw <= 0 || sh <= 0) return;
    const scale = Math.min(sw / meta.width, sh / meta.height);
    const cssW = Math.floor(meta.width * scale);
    const cssH = Math.floor(meta.height * scale);
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    gameRef.current?.resize();
  }, [meta]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => sizeCanvas());
    ro.observe(stage);
    return () => ro.disconnect();
  }, [sizeCanvas]);

  // ---- Input -------------------------------------------------------------
  const send = useCallback((a: InputAction) => {
    if (statusRef.current === 'running') gameRef.current?.handleInput(a);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const s = statusRef.current;
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (s === 'running') {
          e.preventDefault();
          pause();
        } else if (s === 'paused' && e.key !== 'Escape') {
          e.preventDefault();
          resume();
        }
        return;
      }
      const action = keyToAction(e.key, true);
      if (!action) return;
      if (action.type === 'primary') {
        // Let Space activate focused buttons normally.
        if (isInteractive(e.target)) return;
        e.preventDefault();
        if (s === 'ready') start();
        else send(action);
        return;
      }
      if (s === 'running') {
        e.preventDefault(); // stop arrow keys from scrolling the page
        if (!e.repeat) send(action);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const action = keyToAction(e.key, false);
      if (action?.type === 'direction') gameRef.current?.handleInput(action);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [pause, resume, start, send]);

  useEffect(() => {
    const canvas = canvasRef.current!;
    return bindPointer(
      canvas,
      {
        logicalWidth: meta.width,
        logicalHeight: meta.height,
        swipe: !!meta.input.swipe,
        track: !!meta.input.track,
        tapOnDown: !!meta.input.tapOnDown,
      },
      (a) => {
        if (a.type === 'primary' && statusRef.current === 'ready') start();
        else send(a);
      },
    );
  }, [meta, send, start]);

  // ---- Auto-pause on interruption ---------------------------------------
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') pause();
    };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
    };
  }, [pause]);

  const dpad = (dir: Direction, label: string, glyph: string) => (
    <button
      type="button"
      className={`dpad-btn dpad-${dir}`}
      aria-label={label}
      onPointerDown={(e) => {
        e.preventDefault();
        send({ type: 'direction', dir, pressed: true });
      }}
      onClick={(e) => {
        // Keyboard activation of the on-screen button (pointer already handled).
        if (e.detail === 0) send({ type: 'direction', dir, pressed: true });
      }}
    >
      <span aria-hidden="true">{glyph}</span>
    </button>
  );

  const showControls = prefs.showControlsHelp;

  return (
    <main id="main" className="game-page">
      <div className="hud" role="group" aria-label={`${meta.title} controls`}>
        <a className="btn btn-ghost" href={href.home()} aria-label={t.backToHome}>
          ← <span className="hide-narrow">{t.home}</span>
        </a>
        <h1 className="hud-title">{meta.title}</h1>
        <div className="hud-scores" aria-live="polite">
          <span>
            {t.score} <strong>{score}</strong>
          </span>
          <span className="muted">
            {t.best} <strong>{Math.max(best, score)}</strong>
          </span>
        </div>
        <div className="hud-actions">
          {status === 'running' ? (
            <button type="button" className="btn btn-ghost" onClick={pause} aria-label={t.pause}>
              <span aria-hidden="true">❚❚</span>
            </button>
          ) : status === 'paused' ? (
            <button type="button" className="btn btn-ghost" onClick={resume} aria-label={t.resume}>
              <span aria-hidden="true">▶</span>
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={restart}
            aria-label={t.restart}
            disabled={status === 'loading' || status === 'error'}
          >
            <span aria-hidden="true">↻</span>
          </button>
        </div>
      </div>
      {hudStatus && <p className="hud-status">{hudStatus}</p>}

      <div className="stage" ref={stageRef}>
        <canvas
          ref={canvasRef}
          className="game-canvas"
          tabIndex={0}
          aria-label={`${meta.title} game area. ${meta.controls.keyboard}.`}
        />

        {status !== 'running' && (
          <div className="overlay" role="dialog" aria-modal="false" aria-labelledby="overlay-title">
            {status === 'loading' && <p id="overlay-title">{t.loading}</p>}
            {status === 'error' && (
              <>
                <p id="overlay-title">{t.loadError}</p>
                <a className="btn btn-accent" href={href.home()}>
                  {t.backToHome}
                </a>
              </>
            )}
            {status === 'ready' && (
              <>
                <h2 id="overlay-title">{meta.title}</h2>
                <p className="muted">{meta.description}</p>
                <button type="button" className="btn btn-accent btn-lg" onClick={start} autoFocus>
                  {t.start}
                </button>
                <p className="small muted">
                  {meta.controls.touch}
                  <br />
                  {meta.controls.keyboard} · {t.pauseHint}
                </p>
              </>
            )}
            {status === 'paused' && (
              <>
                <h2 id="overlay-title">{t.paused}</h2>
                <button type="button" className="btn btn-accent btn-lg" onClick={resume} autoFocus>
                  {t.resume}
                </button>
                <div className="row">
                  <button type="button" className="btn btn-ghost" onClick={restart}>
                    {t.restart}
                  </button>
                  <a className="btn btn-ghost" href={href.home()}>
                    {t.backToHome}
                  </a>
                </div>
              </>
            )}
            {status === 'over' && (
              <>
                <h2 id="overlay-title">{t.gameOver}</h2>
                <p className="final-score">
                  {score} <span className="muted small">{meta.scoreLabel}</span>
                </p>
                {newBest ? (
                  <p className="new-best">★ {t.newBest}</p>
                ) : (
                  <p className="muted">
                    {t.best}: {best}
                  </p>
                )}
                <button type="button" className="btn btn-accent btn-lg" onClick={restart} autoFocus>
                  {t.playAgain}
                </button>
                <a className="btn btn-ghost" href={href.home()}>
                  {t.backToHome}
                </a>
              </>
            )}
          </div>
        )}
      </div>

      {meta.input.dpad && (
        <div className="dpad" aria-label="Direction pad" role="group">
          {dpad('up', 'Up', '▲')}
          {dpad('left', 'Left', '◀')}
          {dpad('right', 'Right', '▶')}
          {dpad('down', 'Down', '▼')}
        </div>
      )}

      {showControls && (
        <p className="controls-help small muted">
          <span className="touch-only">{meta.controls.touch}</span>
          <span className="pointer-only">
            {meta.controls.keyboard} · {t.pauseHint}
          </span>
        </p>
      )}
    </main>
  );
}
