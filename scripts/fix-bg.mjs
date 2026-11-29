// Layer LATAR di Figma semi-transparan di atas fill kuning milik frame. Ekspor contentsOnly
// kehilangan fill itu. Script ini memperkirakan fill frame (polinomial halus per kanal) dari
// piksel yang tidak tertutup layer lain, lalu "memanggang" bg = latar over fill.
// Pakai: node scripts/fix-bg.mjs <dir-png-layer>
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawDir = process.argv[2];
const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'assets/manifest.json'), 'utf8'));
const W = 1920, H = 1080, S = 0.5;

// slide referensi per key bg
const ref = {};
for (const [id, s] of Object.entries(manifest.slides)) {
  const bg = s.layers.find(l => l.kind === 'bg').key;
  (ref[bg] ||= []).push(id);
}

function basis(x, y) {
  const u = x / W, v = y / H;
  return [1, u, v, u * v, u * u, v * v, u * u * v, u * v * v, u * u * u, v * v * v];
}
function solve(A, b) { // normal equations, gaussian elimination
  const n = A[0].length, M = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (let r = 0; r < A.length; r++) for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) M[i][j] += A[r][i] * A[r][j];
    M[i][n] += A[r][i] * b[r];
  }
  for (let i = 0; i < n; i++) {
    let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; }
  }
  return M.map((row, i) => row[n] / row[i]);
}

for (const [key, slides] of Object.entries(ref)) {
  const raw = await sharp(path.join(rawDir, key + '.png')).ensureAlpha().raw().toBuffer();
  const A = [], bs = [[], [], []];
  for (const id of slides) {
    const s = manifest.slides[id];
    // mask cakupan layer non-bg
    const comps = [];
    for (const l of s.layers) {
      if (l.kind === 'bg') continue;
      const w = Math.round(l.w * S), h = Math.round(l.h * S), left = Math.round(l.x * S), top = Math.round(l.y * S);
      let input = l.kind === 'shell'
        ? Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#fff"/></svg>`)
        : await sharp(path.join(ROOT, 'assets/layers', l.key + '.webp')).resize(w, h, { fit: 'fill' }).png().toBuffer();
      if (l.kind === 'shell') { // shadow kartu: perlebar area
        comps.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w + 120}" height="${h + 140}"><rect width="${w + 120}" height="${h + 140}" fill="#fff"/></svg>`), left: Math.max(0, left - 60), top: Math.max(0, top - 20) });
        continue;
      }
      const cl = Math.max(0, -left), ct = Math.max(0, -top);
      const cw = Math.min(w - cl, W - Math.max(left, 0)), ch = Math.min(h - ct, H - Math.max(top, 0));
      if (cw <= 0 || ch <= 0) continue;
      if (cl || ct || cw !== w || ch !== h) input = await sharp(input).extract({ left: cl, top: ct, width: cw, height: ch }).toBuffer();
      comps.push({ input, left: Math.max(left, 0), top: Math.max(top, 0) });
    }
    const cover = await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(comps).ensureAlpha().extractChannel(3).raw().toBuffer();
    const flat = await sharp(path.join(ROOT, 'assets/flat', id + '.webp')).removeAlpha().raw().toBuffer();
    for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) {
      const i = y * W + x;
      if (cover[i] > 2) continue;
      const a = raw[i * 4 + 3] / 255;
      if (a > 0.9) continue;
      A.push(basis(x, y));
      for (let c = 0; c < 3; c++) bs[c].push((flat[i * 3 + c] - a * raw[i * 4 + c]) / (1 - a));
    }
  }
  const coef = bs.map(b => solve(A, b));
  const out = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = raw[i * 4 + 3] / 255, B = basis(x, y);
    for (let c = 0; c < 3; c++) {
      let Y = 0; for (let k = 0; k < B.length; k++) Y += coef[c][k] * B[k];
      Y = Math.max(0, Math.min(255, Y));
      out[i * 3 + c] = Math.round(a * raw[i * 4 + c] + (1 - a) * Y);
    }
  }
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(ROOT, 'assets/layers', key + '.webp'));
  console.log(key, 'samples', A.length, 'via', slides.join(','));
}
