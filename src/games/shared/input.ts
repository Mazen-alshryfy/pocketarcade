import type { Direction, InputAction } from './contract';

const KEY_DIRECTIONS: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  W: 'up',
  s: 'down',
  S: 'down',
  a: 'left',
  A: 'left',
  d: 'right',
  D: 'right',
};

export function keyToAction(key: string, pressed: boolean): InputAction | null {
  const dir = KEY_DIRECTIONS[key];
  if (dir) return { type: 'direction', dir, pressed };
  if (pressed && key === ' ') return { type: 'primary' };
  return null;
}

/** Minimum swipe distance in CSS pixels. */
export const SWIPE_THRESHOLD = 24;

export function swipeDirection(dx: number, dy: number, threshold = SWIPE_THRESHOLD): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < threshold) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export interface PointerBindingOptions {
  logicalWidth: number;
  logicalHeight: number;
  /** Emit swipe directions (Snake). */
  swipe: boolean;
  /** Emit pointer positions (paddle games). */
  track: boolean;
  /** Fire `primary` on touch-down instead of on release (timing games). */
  tapOnDown?: boolean;
}

/**
 * Attach pointer listeners to the canvas, translating touches/mouse into
 * InputActions. Returns a cleanup function.
 */
export function bindPointer(
  canvas: HTMLCanvasElement,
  opts: PointerBindingOptions,
  emit: (action: InputAction) => void,
): () => void {
  let start: { x: number; y: number; id: number; swiped: boolean } | null = null;

  const toLogical = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * opts.logicalWidth,
      y: ((e.clientY - r.top) / r.height) * opts.logicalHeight,
    };
  };

  const down = (e: PointerEvent) => {
    e.preventDefault();
    canvas.setPointerCapture?.(e.pointerId);
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, swiped: false };
    if (opts.track) emit({ type: 'pointer', ...toLogical(e), phase: 'down' });
    if (opts.tapOnDown) emit({ type: 'primary' });
  };
  const move = (e: PointerEvent) => {
    if (opts.track && (start || e.pointerType === 'mouse')) {
      emit({ type: 'pointer', ...toLogical(e), phase: 'move' });
    }
    if (opts.swipe && start && start.id === e.pointerId) {
      const dir = swipeDirection(e.clientX - start.x, e.clientY - start.y);
      if (dir) {
        emit({ type: 'direction', dir, pressed: true });
        // Re-anchor so a continuous drag can chain turns.
        start = { x: e.clientX, y: e.clientY, id: e.pointerId, swiped: true };
      }
    }
  };
  const up = (e: PointerEvent) => {
    if (!start || start.id !== e.pointerId) return;
    if (opts.track) emit({ type: 'pointer', ...toLogical(e), phase: 'up' });
    const moved = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (!opts.tapOnDown && !start.swiped && moved < 10) emit({ type: 'primary' });
    start = null;
  };
  const cancel = () => {
    start = null;
  };

  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', cancel);
  return () => {
    canvas.removeEventListener('pointerdown', down);
    canvas.removeEventListener('pointermove', move);
    canvas.removeEventListener('pointerup', up);
    canvas.removeEventListener('pointercancel', cancel);
  };
}
