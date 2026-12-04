// news-image-20261204-v2 — "The World in One Picture"
// Sums up the world news of FRIDAY 4 DECEMBER 2026 in one 1024x1024 PNG.
// Drawn entirely in code: own PNG encoder, own 5x7 bitmap font, own vector
// scenes. Node stdlib only (node:zlib, node:fs, node:path, node:url).
// No network, no clock, no randomness: two runs write identical bytes.
//
// Stories (all first reported or happening on Friday 4 December 2026):
//  1. UN still has no successor for Guterres after 10 straw polls (AP, 4 Dec)
//  2. RBI raises India's repo rate 50 bps to 6% (Reuters / RBI, 4 Dec)
//  3. Ukraine peace talks resume in Washington on Friday (Reuters, 4 Dec)
//  4. Geminid meteor shower visible from Friday, peaks 14 Dec (BBC)
//  5. 'Maatrubhumi' opens in cinemas on Friday (Times of India)
//  6. Apple seeds iOS 27.3 beta 3 (Mashable, first reported 4 Dec 03:54 UTC)
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------- CRC32 (PNG chunks) ----------
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(w: number, h: number, rgb: Buffer): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 3));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 3)] = 0; // filter: none
    rgb.copy(raw, y * (1 + w * 3) + 1, y * w * 3, (y + 1) * w * 3);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- Canvas ----------
const W = 1024;
const H = 1024;
const buf = Buffer.alloc(W * H * 3);

type RGB = [number, number, number];
const INK: RGB = [26, 26, 26];
const PAPER: RGB = [247, 243, 232];
const RED: RGB = [178, 34, 28];
const NAVY: RGB = [24, 44, 84];
const GOLD: RGB = [176, 132, 40];
const SKY: RGB = [16, 24, 54];
const TEAL: RGB = [18, 92, 96];
const GREY: RGB = [120, 116, 104];
const WHITE: RGB = [255, 255, 255];
const CREAM: RGB = [232, 224, 200];

function px(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(W, Math.ceil(x + w));
  const y1 = Math.min(H, Math.ceil(y + h));
  for (let yy = y0; yy < y1; yy++)
    for (let xx = x0; xx < x1; xx++) px(xx, yy, c);
}

function strokeRect(x: number, y: number, w: number, h: number, c: RGB, t = 2): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function hline(x0: number, x1: number, y: number, c: RGB, t = 1): void {
  for (let t2 = 0; t2 < t; t2++) for (let x = x0; x <= x1; x++) px(x, y + t2, c);
}

function vline(x: number, y0: number, y1: number, c: RGB, t = 1): void {
  for (let t2 = 0; t2 < t; t2++) for (let y = y0; y <= y1; y++) px(x + t2, y, c);
}

// Bresenham line, thickness t (square brush).
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;
  let x = x0;
  let y = y0;
  for (;;) {
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++)
      if (x * x + y * y <= r * r) px(cx + x, cy + y, c);
}

function strokeCircle(cx: number, cy: number, r: number, c: RGB, t = 2): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    const x = Math.round(cx + r * Math.cos(rad));
    const y = Math.round(cy + r * Math.sin(rad));
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}

// Filled triangle (scanline).
function fillTri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const a = Math.min(...xs);
      const b = Math.max(...xs);
      for (let x = Math.ceil(a); x <= Math.floor(b); x++) px(x, y, c);
    }
  }
}

// ---------- 5x7 bitmap font ----------
// Each glyph: 7 rows of 5 cells, "#" = on, "." = off.
const FONT: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", ".#..."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".##..", ".#..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "%": ["##..#", "##.#.", "...#.", "..#..", ".#...", "#.#.#", "#.###"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  "&": [".###.", "#...#", "#...#", ".#...", "#.#.#", "#..#.", ".##.#"],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  _: [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  "·": [".....", ".....", ".....", ".##..", ".##..", ".....", "....."],
};

function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}

function drawText(x: number, y: number, s: string, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] ?? FONT["?"];
    for (let r = 0; r < 7; r++)
      for (let col = 0; col < 5; col++)
        if (g[r][col] === "#") fillRect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}

function drawTextCentred(cx: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}

// Greedy word wrap; returns lines that fit maxW at the given scale.
function wrap(s: string, maxW: number, scale: number): string[] {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const test = cur ? cur + " " + w : w;
    if (textWidth(test, scale) <= maxW) {
      cur = test;
    } else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function drawPara(x: number, y: number, s: string, maxW: number, scale: number, c: RGB, lh?: number): number {
  const lines = wrap(s, maxW, scale);
  const step = lh ?? 9 * scale;
  lines.forEach((ln, i) => drawText(x, y + i * step, ln, scale, c));
  return y + lines.length * step;
}

// ---------- Panel chrome ----------
function panel(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, WHITE);
  strokeRect(x, y, w, h, INK, 2);
}

function kicker(x: number, y: number, s: string, c: RGB): void {
  drawText(x, y, s, 2, c);
  hline(x, x + textWidth(s, 2), y + 17, c, 2);
}

function headline(x: number, y: number, s: string, scale: number, c: RGB): void {
  drawText(x, y, s, scale, c);
}

// ---------- Scene 1: UN — globe, ballot box, empty chair ----------
function sceneUN(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, NAVY);
  // stars
  const stars: [number, number][] = [
    [18, 14], [52, 30], [88, 10], [120, 26], [150, 12], [30, 52], [140, 52],
    [66, 8], [104, 44], [8, 34], [164, 34],
  ];
  for (const [sx, sy] of stars) fillRect(x + sx, y + sy, 3, 3, WHITE);
  // globe
  const cx = x + 78;
  const cy = y + 88;
  fillCircle(cx, cy, 58, [58, 110, 150]);
  strokeCircle(cx, cy, 58, WHITE, 3);
  strokeCircle(cx, cy, 30, WHITE, 2);
  line(cx - 58, cy, cx + 58, cy, WHITE, 2);
  // meridians (ellipses approximated with vertical chords)
  for (const off of [-34, -17, 17, 34]) {
    const half = Math.round(58 * Math.sqrt(1 - (off / 58) * (off / 58)));
    line(cx + off, cy - half, cx + off, cy + half, WHITE, 2);
  }
  // land blobs (stylised)
  fillCircle(cx - 18, cy - 20, 12, GOLD);
  fillCircle(cx + 22, cy + 8, 14, GOLD);
  fillCircle(cx - 4, cy + 30, 9, GOLD);
  // ballot box with "10"
  const bx = x + 168;
  const by = y + 96;
  fillRect(bx, by, 92, 58, CREAM);
  strokeRect(bx, by, 92, 58, INK, 3);
  fillRect(bx + 30, by - 8, 32, 10, CREAM);
  strokeRect(bx + 30, by - 8, 32, 10, INK, 2);
  drawText(bx + 34, by + 14, "10", 4, RED);
  drawText(bx + 8, by + 40, "POLLS", 2, INK);
  // empty chair silhouette (no one to sit in it)
  const chx = x + 292;
  const chy = y + 96;
  fillRect(chx, chy, 10, 58, GOLD);
  fillRect(chx + 10, chy + 26, 46, 10, GOLD);
  fillRect(chx + 46, chy + 36, 10, 18, GOLD);
  drawText(x + 392, y + 160, "NO WINNER YET", 2, WHITE);
  drawText(x + 12, y + 160, "THE CHAIR STAYS EMPTY", 2, WHITE);
}

// ---------- Scene 2: RBI — bank facade, big 6.00% ----------
function sceneRBI(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [238, 228, 200]);
  // bank facade
  const bx = x + 18;
  const by = y + 14;
  fillTri(bx + 4, by, bx + 128, by, bx + 66, by - 12, GOLD);
  strokeRect(bx, by, 132, 8, INK, 2);
  for (let i = 0; i < 4; i++) {
    const colx = bx + 10 + i * 32;
    fillRect(colx, by + 8, 12, 44, WHITE);
    strokeRect(colx, by + 8, 12, 44, INK, 2);
  }
  fillRect(bx, by + 52, 132, 8, INK);
  fillRect(bx - 6, by + 60, 144, 5, GREY);
  fillRect(bx - 12, by + 65, 156, 5, GREY);
  // big rate
  drawText(x + 186, y + 8, "6.00%", 4, RED);
  drawText(x + 186, y + 40, "REPO RATE", 2, INK);
  // up arrow
  line(x + 322, y + 58, x + 322, y + 18, RED, 4);
  line(x + 322, y + 18, x + 310, y + 32, RED, 4);
  line(x + 322, y + 18, x + 334, y + 32, RED, 4);
  drawText(x + 18, y + 84, "+50 BPS - SURPRISE HIKE", 2, RED);
}

// ---------- Scene 3: talks — round table, three flags ----------
function sceneTalks(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [222, 232, 226]);
  // three flags on poles along the top
  const flags: [number, RGB[]][] = [
    [52, [[0, 32, 96], [255, 255, 255], [200, 16, 46]]], // France
    [160, [[0, 0, 0], [221, 0, 0], [255, 206, 0]]], // Germany
    [268, [[200, 16, 46], [255, 255, 255], [0, 32, 96]]], // UK
  ];
  for (const [fx, cols] of flags) {
    vline(x + fx, y + 4, y + 30, INK, 3);
    for (let i = 0; i < 3; i++) fillRect(x + fx + 3 + i * 12, y + 6, 12, 18, cols[i]);
    strokeRect(x + fx + 3, y + 6, 36, 18, INK, 2);
  }
  // round table below the flags
  fillCircle(x + 172, y + 58, 26, [150, 104, 60]);
  strokeCircle(x + 172, y + 58, 26, INK, 3);
  fillCircle(x + 172, y + 58, 17, [178, 132, 84]);
  drawText(x + 12, y + 88, "UK - FRANCE - GERMANY", 2, INK);
}

// ---------- Scene 4: Geminids — night sky, meteors ----------
function sceneSky(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  const stars: [number, number][] = [
    [12, 10], [40, 26], [70, 8], [104, 20], [140, 10], [176, 28], [210, 12],
    [244, 24], [272, 8], [24, 48], [90, 44], [160, 46], [230, 46], [290, 40],
    [56, 62], [120, 60], [200, 62], [262, 60],
  ];
  for (const [sx, sy] of stars) fillRect(x + sx, y + sy, 3, 3, WHITE);
  // three meteors with triple tails
  const meteors: [number, number, number][] = [
    [60, 30, 46], [170, 18, 58], [120, 56, 40],
  ];
  for (const [mx, my, len] of meteors) {
    fillCircle(x + mx, y + my, 4, WHITE);
    for (let k = 0; k < 3; k++) {
      line(x + mx - 6 - k * 2, y + my + 6 + k * 3, x + mx - 6 - k * 2 - len, y + my + 6 + k * 3 + len, [200, 220, 255], 2);
    }
  }
  // horizon
  fillRect(x, y + h - 26, w, 26, [20, 40, 28]);
  fillCircle(x + 250, y + h - 26, 14, [210, 200, 160]);
  drawText(x + 12, y + h - 20, "PEAKS 14 DECEMBER", 2, WHITE);
}

// ---------- Scene 5: cinema — marquee screen, seats ----------
function sceneCinema(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [44, 20, 28]);
  // screen
  fillRect(x + 16, y + 12, w - 32, 66, [250, 240, 200]);
  strokeRect(x + 16, y + 12, w - 32, 66, GOLD, 3);
  drawTextCentred(x + w / 2, y + 20, "MAATRUBHUMI", 3, RED);
  drawTextCentred(x + w / 2, y + 46, "MAY WAR REST", 2, INK);
  drawTextCentred(x + w / 2, y + 62, "IN PEACE", 2, INK);
  // seats
  for (let r = 0; r < 2; r++) {
    for (let i = 0; i < 7; i++) {
      const sx = x + 22 + i * 38;
      const sy = y + 92 + r * 26;
      fillRect(sx, sy, 28, 18, [120, 30, 34]);
      strokeRect(sx, sy, 28, 18, INK, 2);
    }
  }
  drawText(x + 12, y + h - 20, "IN CINEMAS TODAY", 2, GOLD);
}

// ---------- Scene 6: iOS — phone with beta screen ----------
function scenePhone(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, [226, 232, 240]);
  // phone body
  const px0 = x + 108;
  const py0 = y + 10;
  fillRect(px0, py0, 96, 128, INK);
  fillRect(px0 + 6, py0 + 6, 84, 116, [240, 244, 248]);
  fillRect(px0 + 34, py0 + 10, 28, 6, INK); // notch
  drawTextCentred(px0 + 48, py0 + 24, "iOS", 3, INK);
  drawTextCentred(px0 + 48, py0 + 50, "27.3", 4, NAVY);
  drawTextCentred(px0 + 48, py0 + 86, "BETA 3", 2, RED);
  // signal bars + battery
  for (let i = 0; i < 4; i++) fillRect(px0 + 10 + i * 7, py0 + 112 - i * 4, 5, 6 + i * 4, INK);
  fillRect(px0 + 62, py0 + 110, 20, 8, INK);
  fillRect(px0 + 64, py0 + 112, 16, 4, [60, 200, 90]);
  drawText(x + 12, y + h - 20, "THIRD TEST BUILD", 2, INK);
}

// ---------- Page layout ----------
function drawPage(): void {
  fillRect(0, 0, W, H, PAPER);

  // Masthead
  drawTextCentred(W / 2, 26, "THE WORLD IN ONE PICTURE", 5, INK);
  hline(24, 1000, 70, INK, 3);

  // Date band
  fillRect(24, 78, 976, 48, RED);
  drawTextCentred(W / 2, 88, "FRIDAY 4 DECEMBER 2026", 4, WHITE);

  // Strapline
  drawTextCentred(
    W / 2,
    136,
    "SIX STORIES FROM ONE DAY - EVERY ONE FIRST REPORTED OR HAPPENING TODAY",
    2,
    GREY,
  );

  // ---- Lead panel: UN deadlock ----
  const lx = 24;
  const ly = 156;
  const lw = 584;
  const lh = 360;
  panel(lx, ly, lw, lh);
  kicker(lx + 16, ly + 14, "UNITED NATIONS - NEW YORK", RED);
  headline(lx + 16, ly + 42, "NO CHIEF FOR THE UN", 4, INK);
  drawPara(
    lx + 16,
    ly + 80,
    "THE SECURITY COUNCIL STILL CANNOT AGREE ON A SUCCESSOR TO ANTONIO GUTERRES AFTER 10 STRAW POLLS. HIS TERM ENDS ON 31 DECEMBER - THE UN MAY ENTER 2027 WITH NO LEADER.",
    lw - 32,
    2,
    INK,
  );
  sceneUN(lx + 16, ly + 158, lw - 32, 180);
  drawText(lx + 16, ly + 344, "FIRST REPORTED 4 DECEMBER 2026 - SOURCE: ASSOCIATED PRESS", 1, GREY);

  // ---- Right column: RBI ----
  const rx = 624;
  const rw = 376;
  panel(rx, 156, rw, 174);
  kicker(rx + 16, 156 + 12, "ECONOMY - INDIA", RED);
  headline(rx + 16, 156 + 36, "RATE UP TO 6%", 3, INK);
  sceneRBI(rx + 16, 156 + 64, rw - 32, 104);

  // ---- Right column: Ukraine talks ----
  panel(rx, 342, rw, 174);
  kicker(rx + 16, 342 + 12, "PEACE - WASHINGTON", RED);
  headline(rx + 16, 342 + 36, "RUBIO HOSTS TALKS", 3, INK);
  sceneTalks(rx + 16, 342 + 64, rw - 32, 104);

  // ---- Bottom row ----
  const by = 528;
  const bh = 360;
  const bw = 312;
  // Geminids
  panel(24, by, bw, bh);
  kicker(24 + 16, by + 12, "SKY - TONIGHT", RED);
  headline(24 + 16, by + 36, "SHOOTING STARS", 3, INK);
  drawPara(
    24 + 16,
    by + 66,
    "THE GEMINID METEOR SHOWER IS VISIBLE FROM FRIDAY NIGHT AND PEAKS ON 14 DECEMBER.",
    bw - 32,
    2,
    INK,
  );
  sceneSky(24 + 16, by + 150, bw - 32, 196);
  // Cinema
  panel(352, by, bw, bh);
  kicker(352 + 16, by + 12, "CINEMA - INDIA", RED);
  headline(352 + 16, by + 36, "MAATRUBHUMI", 3, INK);
  drawPara(
    352 + 16,
    by + 66,
    "SALMAN KHAN'S 'MAATRUBHUMI: MAY WAR REST IN PEACE' OPENS IN CINEMAS ON FRIDAY AS PLANNED.",
    bw - 32,
    2,
    INK,
  );
  sceneCinema(352 + 16, by + 150, bw - 32, 196);
  // iOS
  panel(680, by, bw, bh);
  kicker(680 + 16, by + 12, "TECH - APPLE", RED);
  headline(680 + 16, by + 36, "iOS 27.3 BETA 3", 3, INK);
  drawPara(
    680 + 16,
    by + 66,
    "APPLE SEEDS THE THIRD TEST BUILD OF iOS 27.3, WITH THREE NEW FEATURES FOR TESTERS.",
    bw - 32,
    2,
    INK,
  );
  scenePhone(680 + 16, by + 150, bw - 32, 196);

  // ---- Ticker ----
  fillRect(24, 900, 976, 40, NAVY);
  drawTextCentred(
    W / 2,
    913,
    "UN WITHOUT A CHIEF - RBI 6% - TALKS RESUME - GEMINIDS - MAATRUBHUMI - iOS 27.3",
    2,
    WHITE,
  );

  // ---- Sources footer ----
  drawTextCentred(
    W / 2,
    952,
    "SOURCES: ASSOCIATED PRESS - REUTERS - RESERVE BANK OF INDIA - BBC - TIMES OF INDIA - MASHABLE",
    1,
    INK,
  );
  drawTextCentred(
    W / 2,
    968,
    "ALL STORIES FIRST REPORTED OR HAPPENING ON FRIDAY 4 DECEMBER 2026",
    1,
    INK,
  );
}

// ---------- main ----------
function main(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const outDir =
    process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "output");
  drawPage();
  const png = encodePNG(W, H, buf);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "entry.png"), png);
}

main();
