// Komposit layer per slide (skala 0.5 -> 1920x1080) lalu bandingkan dengan assets/flat/VTxx.webp.
// Slide dengan rata-rata error >= 2% ditandai fail -> build-assets.mjs akan set mode "flat".
// Pakai: node scripts/verify.mjs [--write-diff]
import sharp from 'sharp';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await fs.readFile(path.join(ROOT, 'assets/manifest.json'), 'utf8'));
const S = 0.5, W = 1920, H = 1080;
const writeDiff = process.argv.includes('--write-diff');
const result = {};

for (const [id, slide] of Object.entries(manifest.slides)) {
  const comps = [];
  for (const l of slide.layers) {
    const left = Math.round(l.x * S), top = Math.round(l.y * S);
    const w = Math.round(l.w * S), h = Math.round(l.h * S);
    let input;
    if (l.kind === 'shell') {
      input = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="13" fill="#FFFBEA"/></svg>`);
    } else {
      input = await sharp(path.join(ROOT, 'assets/layers', l.key + '.webp')).resize(w, h, { fit: 'fill' }).png().toBuffer();
    }
    // potong bagian yang keluar dari kanvas
    const cl = Math.max(0, -left), ct = Math.max(0, -top);
    const cw = Math.min(w - cl, W - Math.max(left, 0)), ch = Math.min(h - ct, H - Math.max(top, 0));
    if (cw <= 0 || ch <= 0) continue;
    if (cl || ct || cw !== w || ch !== h) input = await sharp(input).extract({ left: cl, top: ct, width: cw, height: ch }).toBuffer();
    comps.push({ input, left: Math.max(left, 0), top: Math.max(top, 0) });
  }
  const comp = await sharp({ create: { width: W, height: H, channels: 3, background: '#000' } })
    .composite(comps).removeAlpha().raw().toBuffer();
  const flat = await sharp(path.join(ROOT, 'assets/flat', id + '.webp')).resize(W, H).removeAlpha().raw().toBuffer();
  let sum = 0;
  for (let i = 0; i < comp.length; i++) sum += Math.abs(comp[i] - flat[i]);
  const err = sum / comp.length / 255 * 100;
  result[id] = { err: +err.toFixed(3), fail: err >= 2 };
  console.log(`${id}  error ${err.toFixed(2)}%  ${err >= 2 ? 'FAIL -> flat' : 'ok'}`);
  if (writeDiff) {
    await fs.mkdir(path.join(ROOT, 'scripts/out'), { recursive: true });
    await sharp(comp, { raw: { width: W, height: H, channels: 3 } }).webp().toFile(path.join(ROOT, 'scripts/out', id + '-comp.webp'));
  }
}
await fs.writeFile(path.join(ROOT, 'scripts/verify-result.json'), JSON.stringify(result, null, 1));
