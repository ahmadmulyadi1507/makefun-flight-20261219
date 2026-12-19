# Senja di Selat Sunda — Terbang Rendah

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/ahmadmulyadi1507/makefun-flight-20261219/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/ahmadmulyadi1507/makefun-flight-20261219/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node-%3E%3D22-339933)](https://nodejs.org)

Game terbang lengkap di browser, langsung dari berkas statis — tanpa
unduhan, tanpa koneksi internet. Kamu menerbangkan pesawat kecil dari
atas Selat Sunda saat matahari terbenam: Krakatau mengepul di kejauhan,
mercusuar Anyer menyapu laut dengan sinarnya, perahu nelayan menyalakan
lampu, dan pulau-pulau Banten menggelap di bawah sayap.

Misi setiap ronde: lewati **6 ring emas** berurutan di atas pulau dan
laut, jaga combo tetap hidup, lalu **mendarat di landasan Kasemen**
sebelum gelap tiba. Pendaratan mulus memberi bonus besar; menabrak
pulau, mendarat di laut, atau kehabisan waktu mengakhiri ronde.
Ronde berikutnya angin samping makin kencang dan waktu makin singkat.

## Cara main

1. **Terbang** — `←` `→` / `A` `D` untuk roll (belok), `↑` `↓` / `W` `S`
   untuk hidung turun/naik, atau tahan mouse dan kemudikan ke kursor.
2. **Throttle** — `Shift` menaikkan tenaga mesin, `Spasi` menurunkannya.
   Terlalu pelan pesawat **stall**: hidung harus diturunkan dan throttle
   ditambah, persis seperti pesawat sungguhan.
3. **Ring & combo** — ring berikutnya selalu berwarna emas menyala dengan
   jaraknya di HUD. Ring bersih menaikkan combo (skor x2, x3, …);
   ring terlewat memutus combo.
4. **Mendarat** — setelah ring terakhir, sejajarkan pesawat dengan garis
   tengah landasan berlampu, turun pelan di bawah 165 km/jam.

HUD instrumen menyala menunjukkan **altitude** (meter), **speed**
(km/jam), **heading** pada pita kompas, **throttle**, dan horizon
buatan — semua bergerak mengikuti pesawat.

Suara dibuat dengan Web Audio sintesis (dengung mesin mengikuti
throttle, desir angin, bunyi ring, alarm stall) — tidak ada berkas
audio dan tidak ada permintaan jaringan. Tekan `M` untuk membisukan.

## Menjalankan

```sh
node serve.ts          # lalu buka http://localhost:8080
```

Untuk paket entri make.fun (menyalin `game/` + `screenshots/` dan
menulis `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Butuh Node.js 22 atau lebih baru. Lisensi MIT.
