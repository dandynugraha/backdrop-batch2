# Backdrop Videotron — Graduation Komprestasi Batch 2

Final Mentoring & Graduation Komunitas Prestasi IPB Batch 2 · Minggu, 29 Nov 2026 · Audit Satari

- **Display (videotron):** https://dandynugraha.github.io/backdrop-batch2/
- **Control (laptop operator):** https://dandynugraha.github.io/backdrop-batch2/control.html

Web statis (tanpa backend). Display dikendalikan dari control panel lewat BroadcastChannel + localStorage
(satu browser, satu laptop). Setelah dibuka sekali, semuanya jalan **offline** (service worker), termasuk video.

---

## SOP Hari H

1. Colok laptop ke videotron → `Win + P` → **Extend** (bukan Duplicate). Matikan notifikasi (Focus Assist) & sleep.
2. Buka **`…/control.html`** di Chrome/Edge → klik **🖥 Proyeksikan ke Videotron** → izinkan *Window management* (sekali saja).
   Display terbuka di layar videotron.
3. **Klik sekali di layar videotron** (gerakkan mouse ke layar videotron lalu klik), atau tekan `F` di window display.
   Ini membuat display fullscreen **dan mengaktifkan suara video**. Di header control harus muncul
   `● Display terhubung` · `✓ fullscreen` · `✓ suara aktif`.
   - Kalau gagal: klik **Buka display (window biasa)**, seret window ke videotron, klik sekali / tekan `F`.
   - Atau pakai mode kiosk (lihat di bawah) — langsung fullscreen & suara aktif tanpa klik.
4. Tes: tekan NEXT sekali, lalu **STANDBY** untuk kembali ke VT01.
5. Selama acara kendalikan dari control. Rundown berubah? Drag ⋮⋮, sembunyikan 👁, atau **+ Sisipkan slide**.
   Display tidak pernah keluar dari fullscreen.
6. Darurat: `B` (blackout) atau ganti **Mode → Flat**.

### Video lagu (Indonesia Raya & Himne IPB)

Di rundown, setelah kartu **"Indonesia Raya & Hymne — hadirin berdiri"** (VT09) ada dua item video:

| Item | Perilaku |
|---|---|
| ▶ Video Indonesia Raya (1:49) | Diputar otomatis setelah animasi masuk. Selesai → **otomatis lanjut** ke Himne |
| ▶ Video Himne IPB (1:53) | Diputar otomatis. Selesai → tahan di frame akhir; operator tekan NEXT ke Sambutan Ketua |

- Video tampil di bingkai airmail di atas backdrop. Mau **layar penuh tanpa bingkai**? ✎ edit item → centang *Video layar penuh*.
- Saat item video tayang, control menampilkan panel: **Play/Pause, Ulang, Mute, Volume, seek bar** + waktu.
- Kalau muncul ⚠ *"Browser memblokir suara/autoplay"*: klik sekali di layar videotron, lalu tekan ▶ Play di control.
- Kedua video diunduh ke memori display saat dibuka, jadi tetap jalan walau wifi putus.

### Awarding (Rona & Aksara Terbaik)

Setelah kartu **Awarding dan Nominasi** (VT13) ada 5 pasang slide: **kartu judul** ("Rona Terbaik · Cluster …" /
"Aksara Terbaik") → NEXT → **sertifikat pemenang** (PNG dari panitia, `assets/cert/`). Setelah itu rundown
kembali seperti semula (Pembagian Sertifikat, Dokumentasi).

- Rundown yang sudah tersimpan di laptop otomatis mendapat 10 slide ini (disisipkan sebelum Pembagian Sertifikat) — editan lain tidak hilang.
- Sertifikat juga ada di **+ Sisipkan slide** (🏆 Sertifikat …). Ganti PNG: taruh di folder induk lalu `node scripts/build-certs.mjs "<folder>"`.

### Shortcut

| Tombol | Control | Display (fallback tanpa UI) |
|---|---|---|
| `→` `Space` `Enter` `PageDown` | Next | Next |
| `←` `PageUp` | Prev | Prev |
| `B` | Blackout | Blackout |
| `S` | Standby (VT01) | Standby |
| `F` | — | Fullscreen |
| angka + `Enter` (mis. `1` `5` `Enter`) | Lompat ke item #15 | Lompat ke item #15 |
| `Ctrl+Z` | Undo (20 aksi) | — |

Clicker presenter (PageUp/PageDown) langsung bisa dipakai. Kalau control tertutup, keyboard di display tetap
bekerja sendiri (state disimpan di localStorage).

### Mode kiosk (opsional, tanpa klik)

```bat
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --app=https://dandynugraha.github.io/backdrop-batch2/ --window-position=1920,0 --autoplay-policy=no-user-gesture-required
```

Lalu buka control di window Chrome biasa (profil yang sama). Keluar kiosk: `Alt+F4`.

### Kontrol lain

- **Klik item** = langsung tayang (GO). ✎ edit label/catatan/durasi, ⧉ duplikat, 🗑 hapus, 👁/🚫 skip.
- **+ Sisipkan slide**: library VT01–VT17, 2 video, dan **Kartu kustom** (teks bebas memakai kartu airmail VT02).
- **Winner (VT15)**: NEXT pertama = flip reveal pemenang, NEXT berikutnya baru lanjut.
- **Freeze** menghentikan semua animasi (video tetap jalan). **Blackout** fade ke hitam.
- Timer segmen: kuning di 80% durasi rencana, merah di 100%.
- Export/Import JSON rundown, Reset ke default.
- Mode visual: **Full** (semua animasi) · **Lite** (tanpa partikel/grain/light leak, crossfade) · **Flat** (gambar utuh + crossfade, darurat).

---

## Performa (laptop iGPU, mis. Intel HD 620)

- Idle semua slide ±60 fps; transisi rata-rata ±56 fps.
- Efek mahal dihindari: tanpa `mix-blend-mode`/film grain layar penuh, light leak & debu cahaya digambar di satu canvas,
  bayangan kartu & cap pos berupa gambar jadi, sobekan "Cap Pos" memakai clip persegi yang digeser (bukan mask per frame).
- Selama video tayang, partikel & animasi latar dimatikan otomatis.
- Pastikan **hanya satu window display** yang terbuka; tutup tab backdrop lain (dua display = GPU dibagi dua).
- Masih patah-patah di laptop lain? Ganti **Mode → Lite**.

## Struktur

```
index.html            display
control.html          operator
css/                  display.css, control.css
js/stage.js           scaling 3840→viewport, rakit slide dari manifest
js/anim/              ambient.js, entrances.js, transitions.js, particles.js
js/sync.js            BroadcastChannel + localStorage + logika rundown
js/display.js, js/control.js
data/rundown.default.json (+ .js)
assets/manifest.json (+ .js), layers/*.webp, flat/*.webp, thumb/*.webp, video/*.mp4, fonts/
vendor/               gsap, CustomEase, Sortable (lokal, offline)
sw.js, precache.js    service worker
scripts/              build-assets.mjs, fix-bg.mjs, verify.mjs, export-figma.md
```

## Build ulang aset

Lihat `scripts/export-figma.md`. Ringkas:

```bash
npm install
node scripts/build-assets.mjs <dir-png-layer> <dir-png-flat>   # webp + manifest + precache
node scripts/fix-bg.mjs <dir-png-layer>                         # panggang fill kuning frame ke bg
node scripts/verify.mjs                                         # komposit vs flat (< 2%)
node scripts/build-assets.mjs                                   # regenerate manifest/precache
```

Ubah rundown default: edit `data/rundown.default.json` lalu jalankan `node scripts/build-assets.mjs`.

## Catatan untuk pemilik

1. Judul sesi Rino diseragamkan menjadi **"How To Be a Good Mentor?"** (permintaan pemilik). Figma tidak diubah: teks judul lama dihapus dari layer kartu VT03 (`scripts/patch-vt03-title.mjs`) dan judul baru dirender sebagai teks (Fredoka One).
2. VT14/VT15 masih placeholder → default **hidden**.
3. "Mas Ari" di PDF = Restu Rahmana Putra, S.E. (dilabeli "Mas Restu"), sesi dipindah setelah Sambutan PRPM.
