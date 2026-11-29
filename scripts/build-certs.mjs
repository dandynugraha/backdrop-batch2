// Sertifikat awarding (PNG dari panitia) → assets/cert/*.webp (+ thumbnail)
// Pakai: node scripts/build-certs.mjs "<folder berisi SERTIFIKAT AWARDING 0x — ....png>"
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = process.argv[2];
const files = (await fs.readdir(dir)).filter(f => /^SERTIFIKAT AWARDING \d+/i.test(f) && f.toLowerCase().endsWith('.png')).sort();
for (const f of files) {
  const n = f.match(/AWARDING (\d+)/i)[1].padStart(2, '0');
  const src = path.join(dir, f);
  await sharp(src).flatten({ background: '#ffffff' }).webp({ quality: 90 }).toFile(path.join(ROOT, 'assets/cert', `aw${n}.webp`));
  await sharp(src).flatten({ background: '#ffffff' }).resize(320).webp({ quality: 75 }).toFile(path.join(ROOT, 'assets/cert', `aw${n}-t.webp`));
  const m = await sharp(src).metadata();
  console.log(`aw${n}`, m.width, m.height, f);
}
