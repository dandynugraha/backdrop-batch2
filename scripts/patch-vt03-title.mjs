// VT03: judul di Figma "Can I Be a Mentor?" diganti "How To Be a Good Mentor?" (permintaan pemilik, 29 Nov).
// Figma tidak diubah. Script ini menghapus teks judul dari layer kartu (19qy83y → 19qy83yb) dengan
// interpolasi latar per baris; judul baru dirender sebagai teks DOM (Fredoka One) di atas layer itu.
// Pakai: node scripts/patch-vt03-title.mjs
import sharp from 'sharp';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(ROOT, 'assets/layers/19qy83y.webp');
const dst = path.join(ROOT, 'assets/layers/19qy83yb.webp');

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const X0 = 86, X1 = 548, Y0 = 158, Y1 = 352; // kotak judul (piksel gambar skala 0.5)
const px = (x, y, c) => data[(y * W + x) * 4 + c];
const avg = (x, y, c) => (px(x - 1, y, c) + px(x, y, c) + px(x + 1, y, c)) / 3;
for (let y = Y0; y <= Y1; y++) {
  for (let x = X0 + 1; x < X1; x++) {
    const t = (x - X0) / (X1 - X0);
    for (let c = 0; c < 4; c++) data[(y * W + x) * 4 + c] = Math.round(avg(X0, y, c) * (1 - t) + avg(X1, y, c) * t);
  }
}
await sharp(data, { raw: { width: W, height: info.height, channels: 4 } }).webp({ quality: 88, alphaQuality: 100 }).toFile(dst);
console.log('ok', dst);
