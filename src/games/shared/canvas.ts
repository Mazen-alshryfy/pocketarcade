/**
 * Prepare a 2D context so games can draw in logical coordinates
 * (e.g. 480x640) regardless of the canvas's backing-store size.
 */
export function prepareContext(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(canvas.width / logicalWidth, 0, 0, canvas.height / logicalHeight, 0, 0);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** Shared palette so all games match the design system. */
export const palette = {
  bg: '#0b1530',
  panel: '#16264d',
  grid: '#13224a',
  text: '#e6edf7',
  muted: '#8a9bbd',
  cyan: '#2dd4bf',
  teal: '#14b8a6',
  amber: '#fbbf24',
  orange: '#f59e0b',
  violet: '#a78bfa',
  red: '#f87171',
} as const;

export function clear(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, w, h);
}

/** Rounded rectangle path with a fallback for browsers lacking roundRect (iOS < 16). */
export function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
}
