[![make.fun](https://img.shields.io/badge/make.fun-bounty-blue)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun](https://img.shields.io/badge/make.fun-space--exploration--game-7A5CFF)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![make.fun](https://img.shields.io/badge/make.fun-free%20entry-success)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# Kartografer Kepulauan Bintang

Game eksplorasi luar angkasa 2D di canvas: kamu pilot kapal survei Nusantara yang
memetakan gugus bintang dalam 30 Sol. Terbang dengan dorong dan hanyutan (inersia),
pindai tujuh situs bernama — Rinjani, Bromo, Karimun, Sumbawa, Ternate, Lembah Karang,
dan Pulau Terapung yang tersembunyi — kumpulkan Titanium, Es Air, Helium-3, dan
Kristal Lintang, dan isi log penemuanmu sampai peta kepulauan lengkap.

## Cara bermain

- **WASD / panah** — dorong kapal (bahan bakar terkuras; hanyutan tetap jalan).
- **Klik** — tetapkan kursus; kapal mengemudi sendiri ke titik itu.
- **Tahan Spasi** — pindai planet terdekat yang belum disurvei.
- **P** — jeda.

## Aturan

- Bahan bakar dan waktu (Sol) adalah tekanan keputusan: isi bahan bakar hanya di
  Stasiun Pelita, dan misi berakhir saat Sol habis.
- Sabuk asteroid melukai lambung; suar surya berkala mematikan pemindaian dan
  membuat bahan bakar boros dua kali lipat.
- Memindai Lembah Karang menemukan **Peta Kuno**, mengaktifkan Pemindai Dalam dan
  membuka situs tersembunyi Pulau Terapung.
- Survei ketujuh situs untuk memenangkan misi: **PETA KEPULAUAN LENGKAP**.

## Teknologi

- Canvas 2D murni, semua seni digambar dari kode (tanpa file gambar).
- Suara sintetis WebAudio (tanpa file audio).
- Tanpa permintaan jaringan sama sekali — semua berkas lokal di bawah `game/`.
- Sajikan lokal: `node game/serve.ts`, lalu buka http://localhost:8080.

Dibuat untuk bounty [best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200) di make.fun.
