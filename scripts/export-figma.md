# Ekspor aset dari Figma (read-only)

File: `R8Owxvur34PXe9dTC2qSiY` · page `OPREC 63` · frame `VIDEOTRON 01…17` (3840×2160).
**Jangan mengubah apa pun di file Figma.**

1. Figma MCP: `create_session` → untuk tiap key di `EXPORT_MAP` (`scripts/build-assets.mjs`) panggil
   `get_screenshot(nodeId, contentsOnly: true, maxDimension: ceil(max(w,h)/2))`, unduh URL-nya dengan
   `curl -f -L -o <dir-layer>/<key>.png <url>` (URL berumur pendek).
2. Frame utuh: `get_screenshot(<frame nodeId>, maxDimension: 1920)` → `<dir-flat>/VTxx.png`.
3. `node scripts/build-assets.mjs <dir-layer> <dir-flat>`
4. `node scripts/fix-bg.mjs <dir-layer>` — layer `LATAR` di Figma semi-transparan (alpha ±0.4–0.75) di atas fill
   kuning milik frame; ekspor `contentsOnly` kehilangan fill itu. Script ini memperkirakan fill (polinomial halus
   per kanal) dari piksel yang tidak tertutup layer lain lalu memanggangnya ke `bg`.
5. `node scripts/verify.mjs` → error rata-rata per slide (hasil 29 Nov: 0.7–1.4%, semua lolos < 2%).
   Slide yang gagal otomatis diberi `"mode":"flat"` saat `build-assets.mjs` dijalankan lagi.
6. `node scripts/build-assets.mjs` (tanpa argumen) untuk regenerate manifest + `precache.js`.
