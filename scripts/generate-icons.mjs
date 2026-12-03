// Generates the PocketArcade PNG app icons without external dependencies.
// Design: a pixel-art "snake + ball" motif on a deep navy rounded tile.
// Run with: npm run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const NAVY = [11, 21, 48];
const PANEL = [22, 38, 77];
const CYAN = [45, 212, 191];
const AMBER = [251, 191, 36];

// 16x16 motif grid. . = transparent (bg), c = cyan, a = amber, p = panel
const MOTIF = [
  '................',
  '................',
  '..pppppppppppp..',
  '..p..........p..',
  '..p.cccccc...p..',
  '..p.c....c...p..',
  '..p.c....c...p..',
  '..p.c....ccc.p..',
  '..p.c........p..',
  '..p.cccc..aa.p..',
  '..p.......aa.p..',
  '..p..........p..',
  '..pppppppppppp..',
  '................',
  '................',
  '................',
];

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size, { maskable = false, rounded = true } = {}) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  // Maskable icons keep content inside the central 80% safe zone.
  const pad = maskable ? Math.round(size * 0.12) : Math.round(size * 0.02);
  const inner = size - pad * 2;
  const radius = rounded && !maskable ? size * 0.2 : 0;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let color = NAVY;
      let alpha = 255;
      if (radius) {
        const cx = Math.min(Math.max(x + 0.5, radius), size - radius);
        const cy = Math.min(Math.max(y + 0.5, radius), size - radius);
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > radius) alpha = 0;
      }
      const gx = Math.floor(((x - pad) / inner) * 16);
      const gy = Math.floor(((y - pad) / inner) * 16);
      if (gx >= 0 && gx < 16 && gy >= 0 && gy < 16) {
        const ch = MOTIF[gy][gx];
        if (ch === 'c') color = CYAN;
        else if (ch === 'a') color = AMBER;
        else if (ch === 'p') color = PANEL;
      }
      const o = y * (size * 4 + 1) + 1 + x * 4;
      raw[o] = color[0];
      raw[o + 1] = color[1];
      raw[o + 2] = color[2];
      raw[o + 3] = alpha;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function svg() {
  let rects = '';
  MOTIF.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      const fill = ch === 'c' ? '#2dd4bf' : ch === 'a' ? '#fbbf24' : ch === 'p' ? '#16264d' : null;
      if (fill) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${fill}"/>`;
    }),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><rect width="16" height="16" rx="3" fill="#0b1530"/>${rects}</svg>\n`;
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', png(192));
writeFileSync('public/icons/icon-512.png', png(512));
writeFileSync('public/icons/maskable-512.png', png(512, { maskable: true }));
writeFileSync('public/icons/apple-touch-icon.png', png(180, { rounded: false }));
writeFileSync('public/favicon.svg', svg());
console.log('Icons written to public/icons and public/favicon.svg');
