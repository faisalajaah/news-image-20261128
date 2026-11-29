// news-image-20261128 — "THE WORLD TODAY": one 1024x1024 PNG summing up
// Saturday 28 November 2026. Pure Node 22, standard library only.
// Draws a newspaper front page: masthead, four illustrated hero scenes
// (Gulf tanker standoff, California quake, Macy's parade do-over, Old
// Trafford rout) and a 34-story grid, all from real 28 Nov 2026 events.
// Deterministic: no randomness, no time, no network. Writes
// $MAKEFUN_OUTPUT_DIR/entry.png (default /output/entry.png).

import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { join } from 'node:path';

const W = 1024;
const H = 1024;

// ---------- canvas ----------
const px = new Uint8Array(W * H * 3);
const PAPER: [number, number, number] = [247, 242, 232];
const INK: [number, number, number] = [17, 17, 17];
const RED: [number, number, number] = [176, 30, 36];
const BLUE: [number, number, number] = [29, 78, 137];
const GREY: [number, number, number] = [90, 90, 88];
const GOLD: [number, number, number] = [196, 141, 26];

function fill(c: [number, number, number]): void {
  for (let i = 0; i < W * H; i++) { px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; }
}
function set(x: number, y: number, c: [number, number, number]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: [number, number, number]): void {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
  const x0 = Math.max(0, x), y0 = Math.max(0, y), x1 = Math.min(W, x + w), y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) set(xx, yy, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: [number, number, number]): void {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let e = dx + dy, x = x0, y = y0;
  for (;;) { set(x, y, c); if (x === x1 && y === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x += sx; } if (e2 <= dx) { e += dx; y += sy; } }
}
function circle(cx: number, cy: number, r: number, c: [number, number, number]): void {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) set(cx + x, cy + y, c);
}
function ring(cx: number, cy: number, r: number, c: [number, number, number]): void {
  for (let a = 0; a < 360; a += 2) { const t = (a * Math.PI) / 180; set(Math.round(cx + r * Math.cos(t)), Math.round(cy + r * Math.sin(t)), c); }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: [number, number, number]): void {
  const minX = Math.max(0, Math.min(x0, x1, x2)), maxX = Math.min(W - 1, Math.max(x0, x1, x2));
  const minY = Math.max(0, Math.min(y0, y1, y2)), maxY = Math.min(H - 1, Math.max(y0, y1, y2));
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (cx - bx) * (ay - by) - (ax - bx) * (cy - by);
  const area = d(x0, y0, x1, y1, x2, y2);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const w0 = d(x1, y1, x2, y2, x, y), w1 = d(x2, y2, x0, y0, x, y), w2 = d(x0, y0, x1, y1, x, y);
    if ((area > 0 && w0 >= 0 && w1 >= 0 && w2 >= 0) || (area < 0 && w0 <= 0 && w1 <= 0 && w2 <= 0)) set(x, y, c);
  }
}

// ---------- 5x7 bitmap font ----------
// Each glyph: 7 rows, 5 bits each (bit 4 = leftmost pixel).
const F: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11], B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e], D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f], F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f], H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e], J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11], L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11], N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e], P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d], R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e], T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e], V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11], X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04], Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  a: [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f], b: [0x10, 0x10, 0x16, 0x19, 0x11, 0x11, 0x1e],
  c: [0x00, 0x00, 0x0e, 0x10, 0x10, 0x11, 0x0e], d: [0x01, 0x01, 0x0d, 0x13, 0x11, 0x11, 0x0f],
  e: [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0e], f: [0x06, 0x08, 0x1e, 0x08, 0x08, 0x08, 0x08],
  g: [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e], h: [0x10, 0x10, 0x16, 0x19, 0x11, 0x11, 0x11],
  i: [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e], j: [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  k: [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12], l: [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  m: [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x15], n: [0x00, 0x00, 0x16, 0x19, 0x11, 0x11, 0x11],
  o: [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e], p: [0x00, 0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10],
  q: [0x00, 0x00, 0x0d, 0x13, 0x11, 0x0f, 0x01], r: [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  s: [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e], t: [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
  u: [0x00, 0x00, 0x11, 0x11, 0x11, 0x13, 0x0d], v: [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  w: [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a], x: [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  y: [0x00, 0x00, 0x11, 0x11, 0x0f, 0x01, 0x0e], z: [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e], '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f], '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02], '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e], '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e], '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 0, 0x0c, 0x0c], ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0], '"': [0x0a, 0x0a, 0, 0, 0, 0, 0], '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04], '-': [0, 0, 0, 0x0e, 0, 0, 0], '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08], '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13], '$': [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d], '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0], '*': [0, 0x04, 0x15, 0x0e, 0x15, 0x04, 0], '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0], ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e], ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02], '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
};
const BLANK = [0, 0, 0, 0, 0, 0, 0];

function charW(s: number): number { return 6 * s; }
function textW(t: string, s: number): number { return [...t].reduce((a, ch) => a + charW(s), 0) - s; }
function drawChar(x: number, y: number, s: number, c: [number, number, number], ch: string): void {
  const g = F[ch] ?? BLANK;
  for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++) {
    if ((g[r]! >> (4 - col)) & 1) rect(x + col * s, y + r * s, s, s, c);
  }
}
function drawText(x: number, y: number, s: number, c: [number, number, number], t: string): number {
  let cx = x;
  for (const ch of t) { drawChar(cx, y, s, c, ch); cx += charW(s); }
  return cx;
}
function wrap(t: string, maxW: number, s: number): string[] {
  const words = t.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const trial = cur ? cur + ' ' + w : w;
    if (textW(trial, s) <= maxW || !cur) cur = trial;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function drawWrapped(x: number, y: number, maxW: number, s: number, c: [number, number, number], t: string, maxLines: number): number {
  const lines = wrap(t, maxW, s).slice(0, maxLines);
  lines.forEach((ln, i) => drawText(x, y + i * (7 * s + 2), s, c, ln));
  return y + lines.length * (7 * s + 2);
}

// ---------- PNG encoder ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = CRC_TABLE[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  dv.setUint32(8 + data.length, crc);
  return out;
}
function encodePNG(): Buffer {
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H); ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) { raw[y * (1 + W * 3)] = 0; raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1); }
  const idat = deflateSync(raw, { level: 9 });
  const sig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([Buffer.from(sig), Buffer.from(chunk('IHDR', ihdr)), Buffer.from(chunk('IDAT', idat)), Buffer.from(chunk('IEND', new Uint8Array(0)))]);
}

// ---------- masthead ----------
function masthead(): void {
  rect(0, 0, W, 8, INK);
  const title = 'THE WORLD TODAY';
  const tw = textW(title, 5);
  drawText((W - tw) / 2, 22, 5, INK, title);
  rect(16, 66, W - 32, 2, INK);
  const date = 'SATURDAY, 28 NOVEMBER 2026';
  drawText((W - textW(date, 2)) / 2, 74, 2, RED, date);
  const tag = 'ONE DAY  -  ONE PAGE  -  34 STORIES FROM AROUND THE WORLD';
  drawText((W - textW(tag, 1)) / 2, 96, 1, GREY, tag);
  rect(16, 108, W - 32, 2, INK);
}

// ---------- hero scenes ----------
// Panel frame: image area (x,y,w,h) + caption bar below.
function panel(x: number, y: number, w: number, h: number, cap: string, sub: string): void {
  rect(x, y, w, 1, INK); rect(x, y + h + 25, w, 1, INK);
  rect(x, y, 1, h + 26, INK); rect(x + w - 1, y, 1, h + 26, INK);
  drawText(x + 6, y + h + 5, 1, RED, cap);
  drawText(x + 6, y + h + 15, 1, GREY, sub);
}

const SKY: [number, number, number] = [168, 203, 224];
const SEA: [number, number, number] = [38, 96, 130];
const DARKSEA: [number, number, number] = [24, 68, 96];
const SAND: [number, number, number] = [226, 205, 160];
const GREEN: [number, number, number] = [46, 125, 62];
const LIGHTGREEN: [number, number, number] = [92, 168, 96];

// Scene 1: Gulf standoff — tanker and warship on a grey sea.
function sceneGulf(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  circle(x + w - 34, y + 22, 14, [240, 200, 90]);
  rect(x, y + h * 0.55, w, h * 0.45, SEA);
  for (let i = 0; i < 6; i++) rect(x + ((i * 47) % w), y + h * 0.58 + (i % 3) * 12, 34, 3, DARKSEA);
  // tanker
  rect(x + 18, y + h * 0.62, 120, 22, [120, 30, 28]);
  rect(x + 18, y + h * 0.62 - 14, 120, 14, [160, 44, 38]);
  rect(x + 118, y + h * 0.62 - 30, 16, 30, [200, 200, 200]);
  rect(x + 30, y + h * 0.62 - 24, 10, 10, [240, 240, 240]);
  rect(x + 52, y + h * 0.62 - 24, 10, 10, [240, 240, 240]);
  rect(x + 74, y + h * 0.62 - 24, 10, 10, [240, 240, 240]);
  line(x + 126, y + h * 0.62 - 30, x + 126, y + h * 0.62 - 44, INK);
  tri(x + 126, y + h * 0.62 - 44, x + 126, y + h * 0.62 - 34, x + 140, y + h * 0.62 - 39, RED);
  // grey warship, right
  rect(x + w - 88, y + h * 0.70, 76, 14, [110, 116, 120]);
  tri(x + w - 88, y + h * 0.70, x + w - 88, y + h * 0.70 - 16, x + w - 66, y + h * 0.70, [90, 96, 100]);
  rect(x + w - 70, y + h * 0.70 - 22, 8, 8, [90, 96, 100]);
  // smoke puffs from tanker stack
  circle(x + 128, y + h * 0.62 - 46, 5, [200, 200, 200]);
  circle(x + 136, y + h * 0.62 - 54, 6, [210, 210, 210]);
}

// Scene 2: California quake — shaking buildings, cracked ground.
function sceneQuake(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [232, 214, 178]);
  circle(x + 30, y + 24, 13, [240, 200, 90]);
  // buildings, one leaning
  rect(x + 14, y + h * 0.42, 44, h * 0.42, [120, 110, 96]);
  rect(x + 66, y + h * 0.34, 46, h * 0.50, [150, 138, 120]);
  rect(x + 120, y + h * 0.46, 40, h * 0.38, [104, 96, 86]);
  rect(x + 168, y + h * 0.30, 52, h * 0.54, [138, 126, 110]);
  // windows
  for (let b = 0; b < 4; b++) {
    const bx = [x + 14, x + 66, x + 120, x + 168][b]!;
    const by = [y + h * 0.42, y + h * 0.34, y + h * 0.46, y + h * 0.30][b]!;
    for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 3; c2++) rect(bx + 6 + c2 * 12, by + 8 + r * 14, 7, 8, [250, 240, 200]);
  }
  // tilt lines + cracks
  line(x + 66, y + h * 0.34, x + 74, y + h * 0.30, RED);
  line(x + 90, y + h * 0.84, x + 96, y + h * 0.76, INK);
  line(x + 96, y + h * 0.76, x + 88, y + h * 0.68, INK);
  line(x + 150, y + h * 0.84, x + 158, y + h * 0.74, INK);
  line(x + 158, y + h * 0.74, x + 150, y + h * 0.66, INK);
  // ground
  rect(x, y + h * 0.84, w, h * 0.16, [110, 96, 78]);
  // shaking marks
  for (let i = 0; i < 5; i++) {
    const sx = x + 30 + i * 38;
    line(sx, y + 14, sx + 6, y + 20, RED); line(sx + 8, y + 12, sx + 2, y + 20, RED);
  }
}

// Scene 3: Macy's parade — balloon over a city skyline.
function sceneParade(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [140, 190, 230]);
  // skyline
  const heights = [0.42, 0.55, 0.36, 0.60, 0.46, 0.52];
  heights.forEach((hh, i) => {
    const bx = x + 8 + i * 38;
    rect(bx, y + h * (1 - hh) - h * 0.16, 30, h * hh + h * 0.16, [70, 80, 96]);
    for (let r = 0; r < 4; r++) for (let c2 = 0; c2 < 2; c2++) rect(bx + 5 + c2 * 12, y + h * (1 - hh) - h * 0.16 + 8 + r * 12, 6, 7, [250, 220, 120]);
  });
  rect(x, y + h * 0.84, w, h * 0.16, [90, 88, 84]);
  // big round balloon with face
  circle(x + w / 2, y + h * 0.34, 34, [220, 60, 70]);
  circle(x + w / 2 - 12, y + h * 0.34 - 8, 6, [255, 255, 255]);
  circle(x + w / 2 + 12, y + h * 0.34 - 8, 6, [255, 255, 255]);
  circle(x + w / 2 - 12, y + h * 0.34 - 8, 3, INK);
  circle(x + w / 2 + 12, y + h * 0.34 - 8, 3, INK);
  for (let a = 200; a <= 340; a += 10) { const t = (a * Math.PI) / 180; set(Math.round(x + w / 2 + 14 * Math.cos(t)), Math.round(y + h * 0.34 + 6 + 8 * Math.sin(t)), INK); }
  // strings down to handlers
  line(x + w / 2 - 20, y + h * 0.34 + 28, x + w / 2 - 34, y + h * 0.80, INK);
  line(x + w / 2 + 20, y + h * 0.34 + 28, x + w / 2 + 34, y + h * 0.80, INK);
  // handlers (tiny figures)
  for (const hx of [x + w / 2 - 40, x + w / 2 - 28, x + w / 2 + 24, x + w / 2 + 36]) {
    circle(hx, y + h * 0.80, 4, [30, 60, 120]); rect(hx - 3, y + h * 0.80 + 4, 6, 10, [30, 60, 120]);
  }
  // confetti
  const cols: [number, number, number][] = [RED, GOLD, BLUE, GREEN];
  for (let i = 0; i < 24; i++) {
    const cx = x + ((i * 37 + 11) % (w - 8)) + 4;
    const cy = y + ((i * 23 + 7) % Math.floor(h * 0.5)) + 6;
    rect(cx, cy, 4, 2, cols[i % 4]!);
  }
}

// Scene 4: Old Trafford — stadium, scoreboard 0-4.
function sceneStadium(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [120, 170, 210]);
  // stands
  rect(x, y + h * 0.30, w, h * 0.24, [150, 40, 44]);
  for (let i = 0; i < 40; i++) {
    const cx = x + ((i * 29 + 7) % (w - 10)) + 5;
    const cy = y + h * 0.32 + ((i * 13) % Math.floor(h * 0.18));
    circle(cx, cy, 2, i % 3 === 0 ? [255, 255, 255] : [240, 200, 90]);
  }
  // pitch
  rect(x, y + h * 0.54, w, h * 0.46, GREEN);
  rect(x, y + h * 0.54, w, 3, [255, 255, 255]);
  for (let i = 0; i < 5; i++) rect(x + (i % 2) * (w / 2), y + h * 0.54 + Math.floor(i / 2) * (h * 0.15), w / 2, h * 0.075, LIGHTGREEN);
  // goal
  rect(x + 16, y + h * 0.60, 44, 4, [255, 255, 255]); rect(x + 16, y + h * 0.60, 4, 26, [255, 255, 255]); rect(x + 56, y + h * 0.60, 4, 26, [255, 255, 255]);
  // ball
  circle(x + 92, y + h * 0.78, 8, [255, 255, 255]); circle(x + 90, y + h * 0.76, 3, INK);
  // players
  circle(x + 150, y + h * 0.72, 5, RED); rect(x + 147, y + h * 0.72 + 5, 6, 12, RED);
  circle(x + 180, y + h * 0.80, 5, [255, 255, 255]); rect(x + 177, y + h * 0.80 + 5, 6, 12, [255, 255, 255]);
  // scoreboard
  rect(x + w - 96, y + 8, 88, 30, INK);
  drawText(x + w - 90, y + 13, 1, [255, 255, 255], 'MUN 0-4 BRE');
  drawText(x + w - 90, y + 24, 1, GOLD, 'FULL TIME');
}

// ---------- the day's stories: 34 true stories of Sat 28 Nov 2026 ----------
// Headline + one short summary each. All were reported on 28 Nov 2026
// (Reuters, AP, and other wires): the Gulf standoff, Gaza, Ukraine,
// the US midterms aftermath, Black Friday, the quake, the parade,
// Brentford's rout, Taiwan's local polls, Spain's eve-of-vote, and more.
type Story = { tag: string; head: string; body: string };
const STORIES: Story[] = [
  { tag: 'GULF', head: 'US seizes tanker defying Iran blockade', body: 'US forces disable a Palau-flagged ship in the Gulf of Oman after it tried to run the blockade.' },
  { tag: 'HORMUZ', head: 'Tanker hits mine in Strait of Hormuz', body: "Iran's navy says a tanker struck a mine as shippers split over whether the hits were deliberate." },
  { tag: 'HORMUZ', head: 'Iran claims US spy drone shot down', body: 'Tehran says its air defences downed an American reconnaissance drone over the Strait of Hormuz.' },
  { tag: 'ISRAEL', head: 'Netanyahu offers rival first turn as PM', body: 'In a bid to stay in power, Netanyahu offers Gadi Eisenkot the first turn in a rotation unity government.' },
  { tag: 'GAZA', head: 'Israeli strike kills two MSF staff', body: 'Doctors Without Borders condemns a strike that killed two of its workers outside a Gaza clinic.' },
  { tag: 'GAZA', head: 'Israel targets Hamas leader\u2019s last son', body: 'Hamas says Israeli forces tried to kill Khalil al-Hayya\u2019s surviving son in Gaza City.' },
  { tag: 'UKRAINE', head: 'Russia fires 162 drones overnight', body: 'Air defences report 162 incoming drones as strikes hit Dnipro, Bila Tserkva and Kremenchuk.' },
  { tag: 'UKRAINE', head: 'Russia says it downed 1,246 drones', body: 'Moscow claims a record night of interceptions across Russia and annexed Crimea.' },
  { tag: 'UKRAINE', head: 'Zelensky limits war-damage reporting', body: 'Kyiv restricts media coverage of energy sites hit in Russian attacks as winter closes in.' },
  { tag: 'UKRAINE', head: 'Zelensky rebukes Trump over Putin', body: '\u201cLike calling Hitler a friend,\u201d Zelensky says of Trump calling Putin his friend.' },
  { tag: 'EUROPE', head: 'EU budget talks stall; Ukraine loan waits', body: 'Leaders fail to agree the budget; a 45bn euro Ukraine loan is deferred to the end of the year.' },
  { tag: 'EUROPE', head: '24 states back 45bn euro Ukraine loan', body: 'The EU has 24 backers for the loan, but a final decision is still pending.' },
  { tag: 'USA', head: 'Trump holds course after midterm rebuke', body: 'Voters handed Democrats the House and Senate; Trump is reported sticking to his agenda.' },
  { tag: 'USA', head: 'Trump crypto token halves overnight', body: 'World Liberty Financial\u2019s token loses about 50% of its value in a single night.' },
  { tag: 'USA', head: 'Black Friday online sales hit $13.1bn', body: 'US online spending rises 11% to a record, Adobe data shows, as shoppers buy toys and gadgets.' },
  { tag: 'USA', head: 'Macy\u2019s parade gets its do-over', body: 'Postponed by storm winds, the 100th parade marches at last: 100 balloons, 1,000 clowns.' },
  { tag: 'USA', head: 'Magnitude 5.0 quake rattles Los Angeles', body: 'A quake off Manhattan Beach shatters glass at LAX and forces a Delta jet to abort landing.' },
  { tag: 'USA', head: 'Nor\u2019easter clean-up after Thanksgiving', body: 'Power is restored to hundreds of thousands as the East Coast dries out from the storm.' },
  { tag: 'USA', head: 'King tides flood both US coasts', body: 'Record tides near eight feet swamp streets in Newport Beach and wreck part of Pacifica pier.' },
  { tag: 'USA', head: 'Beach Boys\u2019 Mike Love dies at 85', body: 'The co-founder and voice of \u201cCalifornia Girls\u201d and \u201cSurfin\u2019 USA\u201d has died.' },
  { tag: 'BRITAIN', head: 'Princess Kate tells her cancer story', body: 'A new film, \u201cHeal\u201d, shows Catherine reflecting on diagnosis, fear and recovery.' },
  { tag: 'BRITAIN', head: 'UK net migration falls 90% from peak', body: 'Net migration drops to its lowest since 1997, new figures show.' },
  { tag: 'SPORT', head: 'Brentford humiliate Man Utd 4-0', body: 'Wilson scores twice as Pochettino\u2019s home debut ends in rout; United sit 19th, worst start in 40 years.' },
  { tag: 'SPORT', head: 'Leeds climb to sixth; Villa held', body: 'Leeds beat Coventry 3-0; Ipswich fight back twice to draw 2-2 with Aston Villa.' },
  { tag: 'SPORT', head: 'US women seal World Cup place', body: 'The USWNT thrash El Salvador 8-0 in Texas to qualify for the 2027 Women\u2019s World Cup.' },
  { tag: 'SPORT', head: 'Alcaraz leads Spain in Davis Cup semi', body: 'Spain face Great Britain in Bologna; Alcaraz meets Arthur Fery in the singles.' },
  { tag: 'SPORT', head: 'Libertadores final in Montevideo', body: 'Palmeiras meet Estudiantes at the Centenario in the Copa Libertadores final.' },
  { tag: 'TAIWAN', head: 'Opposition keeps Taipei mayoralty', body: 'Taiwan\u2019s local polls: the opposition holds Taipei, but the ruling DPP wins 10 of 22 races.' },
  { tag: 'SPAIN', head: 'Spain votes; far right eye power', body: 'Spaniards vote on Sunday with Vox as kingmaker; the far right could govern for the first time since Franco.' },
  { tag: 'MYANMAR', head: 'Air strikes kill dozens at wedding', body: 'Myanmar\u2019s military hits a wedding venue and a market in the five-year civil war.' },
  { tag: 'AFGHANISTAN', head: 'School blast kills pupils in Kunar', body: 'At least seven pupils die and nearly 100 are hurt in a blast near a school in Asadabad.' },
  { tag: 'NIGERIA', head: 'Gunmen kill 17 in Plateau village', body: 'Seventeen people are killed in an attack on a village in east-central Nigeria.' },
  { tag: 'NIGER', head: '13 National Guard killed in ambush', body: 'Thirteen guards die in an assault during a counter-terrorism mission.' },
  { tag: 'FRANCE', head: 'S&P keeps France at A+, outlook negative', body: 'The rating agency holds its grade as Paris sticks to a 5% deficit target for 2027.' },
];

// ---------- layout ----------
function heroStrip(): void {
  const y = 120, h = 132, gap = 12, w = Math.floor((W - 32 - gap * 3) / 4);
  const scenes = [
    { fn: sceneGulf, cap: 'THE GULF STANDOFF', sub: 'US seizes tanker; Hormuz tense' },
    { fn: sceneQuake, cap: 'QUAKE IN CALIFORNIA', sub: '5.0 off Manhattan Beach' },
    { fn: sceneParade, cap: 'PARADE, AT LAST', sub: '100th Macy\u2019s, two days late' },
    { fn: sceneStadium, cap: 'UNITED HUMBLED', sub: 'Man Utd 0-4 Brentford' },
  ];
  scenes.forEach((s, i) => {
    const x = 16 + i * (w + gap);
    rect(x, y, w, h, [255, 255, 255]);
    s.fn(x + 1, y + 1, w - 2, h - 2);
    panel(x, y, w, h, s.cap, s.sub);
  });
}

function storyGrid(): void {
  const top = 300, bottom = 1004;
  const colW = Math.floor((W - 32 - 2 * 16) / 3);
  const rows = [12, 11, 11];
  let idx = 0;
  for (let c = 0; c < 3; c++) {
    const x = 16 + c * (colW + 16);
    const n = rows[c]!;
    const cellH = Math.floor((bottom - top) / n);
    for (let r = 0; r < n; r++) {
      const s = STORIES[idx++]!;
      const y = top + r * cellH;
      if (r > 0) rect(x, y - 4, colW, 1, [200, 192, 176]);
      drawText(x, y, 1, RED, s.tag);
      const headLines = wrap(s.head, colW, 2).slice(0, 2);
      headLines.forEach((ln, i) => drawText(x, y + 9 + i * 14, 2, INK, ln));
      const bodyY = y + 9 + headLines.length * 14 + 1;
      drawWrapped(x, bodyY, colW, 1, [60, 60, 58], s.body, 2);
    }
    if (c < 2) rect(x + colW + 8, top, 1, bottom - top, [200, 192, 176]);
  }
}

function footer(): void {
  rect(16, 1010, W - 32, 1, INK);
  const f = 'THE WORLD TODAY  -  SATURDAY 28 NOVEMBER 2026  -  34 STORIES, ONE DAY';
  drawText((W - textW(f, 1)) / 2, 1014, 1, GREY, f);
}

// ---------- main ----------
fill(PAPER);
masthead();
heroStrip();
storyGrid();
footer();

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote ${join(outDir, 'entry.png')} (${png.length} bytes, ${W}x${H}, ${STORIES.length} stories)`);
