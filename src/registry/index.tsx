import type { ReactNode } from 'react';
import type { GameModule } from '../games/shared/contract';

export interface GameMeta {
  /** URL-safe id, also used as the storage key for scores. */
  id: string;
  title: string;
  description: string;
  /** Logical playfield size; the canvas keeps this aspect ratio. */
  width: number;
  height: number;
  controls: { touch: string; keyboard: string };
  input: {
    /** Translate swipes on the canvas into directions. */
    swipe?: boolean;
    /** Send pointer positions (paddle games). */
    track?: boolean;
    /** Show an on-screen d-pad on touch devices. */
    dpad?: boolean;
  };
  /** Unit used in score text, e.g. "points". */
  scoreLabel: string;
  preview: ReactNode;
  /** Lazy-loaded so each game is its own chunk. */
  load: () => Promise<GameModule>;
}

const C = { bg: '#0b1530', cyan: '#2dd4bf', teal: '#14b8a6', amber: '#fbbf24', red: '#f87171', text: '#e6edf7', panel: '#16264d' };

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 120 80" role="img" aria-hidden="true" focusable="false" shapeRendering="crispEdges">
    <rect width="120" height="80" fill={C.bg} />
    {children}
  </svg>
);

export const games: GameMeta[] = [
  {
    id: 'snake',
    title: 'Snake',
    description: 'Eat, grow, and don’t bite your own tail.',
    width: 480,
    height: 480,
    controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
    input: { swipe: true, dpad: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="20" y="40" width="50" height="8" fill={C.teal} />
        <rect x="62" y="24" width="8" height="24" fill={C.teal} />
        <rect x="62" y="24" width="22" height="8" fill={C.cyan} />
        <rect x="96" y="25" width="6" height="6" fill={C.amber} />
      </>,
    ),
    load: () => import('../games/snake'),
  },
  {
    id: 'brick-breaker',
    title: 'Brick Breaker',
    description: 'Bounce the ball and clear every brick.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag to move · tap to launch', keyboard: '← → to move · Space to launch' },
    input: { track: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2].map((r) =>
          [0, 1, 2, 3, 4, 5].map((c) => (
            <rect key={`${r}-${c}`} x={8 + c * 18} y={8 + r * 9} width="15" height="6" fill={[C.red, C.amber, C.cyan][r]} />
          )),
        )}
        <circle cx="70" cy="50" r="3" fill={C.text} />
        <rect x="48" y="68" width="26" height="4" fill={C.cyan} />
      </>,
    ),
    load: () => import('../games/brick-breaker'),
  },
  {
    id: 'pong',
    title: 'Pong vs. CPU',
    description: 'Outplay the computer, set after set.',
    width: 480,
    height: 640,
    controls: { touch: 'Drag to move your paddle', keyboard: '← → or A D to move' },
    input: { track: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        <rect x="46" y="8" width="28" height="4" fill={C.amber} />
        {[4, 24, 44, 64, 84, 104].map((x) => (
          <rect key={x} x={x} y="39" width="10" height="2" fill={C.panel} />
        ))}
        <circle cx="78" cy="30" r="3" fill={C.text} />
        <rect x="40" y="68" width="28" height="4" fill={C.cyan} />
      </>,
    ),
    load: () => import('../games/pong'),
  },
  {
    id: 'tile-fuse',
    title: 'Tile Fuse',
    description: 'Slide the board, fuse matching tiles, climb the levels.',
    width: 480,
    height: 480,
    controls: { touch: 'Swipe or use the arrow pad', keyboard: 'Arrow keys or WASD' },
    input: { swipe: true, dpad: true },
    scoreLabel: 'points',
    preview: svg(
      <>
        {[0, 1, 2, 3, 4].map((r) =>
          [0, 1, 2, 3, 4].map((c) => (
            <rect key={`${r}-${c}`} x={35 + c * 10.5} y={14 + r * 10.5} width="9" height="9" rx="1.5" fill={C.panel} />
          )),
        )}
        <rect x="35" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
        <rect x="45.5" y="14" width="9" height="9" rx="1.5" fill="#1e3a6e" />
        <rect x="56" y="24.5" width="9" height="9" rx="1.5" fill={C.teal} />
        <rect x="66.5" y="35" width="9" height="9" rx="1.5" fill={C.cyan} />
        <rect x="77" y="45.5" width="9" height="9" rx="1.5" fill={C.amber} />
        <rect x="45.5" y="56" width="9" height="9" rx="1.5" fill="#2b5a9e" />
      </>,
    ),
    load: () => import('../games/tile-fuse'),
  },
];

export const getGame = (id: string): GameMeta | undefined => games.find((g) => g.id === id);

/** A deterministic "game of the day" so the featured card changes daily. */
export function featuredGame(date = new Date()): GameMeta {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return games[day % games.length]!;
}
