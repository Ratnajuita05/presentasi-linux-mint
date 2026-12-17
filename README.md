# Presentasi Web: Analisis Sistem Operasi Linux Mint

Presentasi berbasis **XML + web**. Seluruh isi slide ada di `data/materi.xml`,
lalu `app.js` membaca XML tersebut dan menampilkannya sebagai:

- **Mode Presentasi**: slide 16:9 dengan animasi transisi, elemen yang muncul bertahap,
  diagram arsitektur dan cluster yang bergerak.
- **Mode Laporan**: semua slide berurutan seperti dokumen (bisa dicetak / Save as PDF).

## Struktur berkas

```
index.html        halaman utama
style.css         tampilan dan animasi
app.js            pembaca XML + navigasi slide
data/materi.xml   ISI MATERI (edit di sini untuk mengubah slide)
vercel.json       konfigurasi Vercel
```

## Kontrol

| Tombol | Fungsi |
| --- | --- |
| → / Spasi / PageDown | Slide berikutnya |
| ← / PageUp | Slide sebelumnya |
| Home / End | Slide pertama / terakhir |
| F | Layar penuh |
| L | Pindah ke mode laporan / kembali |
| Geser layar | Navigasi di HP/tablet |

## Menjalankan di komputer sendiri

Browser tidak mengizinkan membaca XML lewat `file://`, jadi pakai server lokal:

```bash
npx serve .
# lalu buka http://localhost:3000
```

## Deploy ke Vercel

**Cara 1, lewat Vercel CLI**

```bash
npm install -g vercel
vercel login
vercel          # jawab pertanyaan; framework: Other, tanpa build command
vercel --prod   # untuk alamat produksi
```

**Cara 2, lewat GitHub**

1. Buat repository baru di GitHub, unggah semua berkas di folder ini.
2. Buka https://vercel.com/new, pilih repository tersebut.
3. Framework Preset: **Other**. Build Command dan Output Directory dikosongkan.
4. Klik **Deploy**. Alamatnya akan berbentuk `nama-proyek.vercel.app`.

## Identitas & aset

- Disusun oleh **Ratna Juita (NIM 51250080)**, Institut Teknologi Sains Bandung.
- Gambar (logo ITSB, foto kampus, logo Linux Mint) ada di `assets/img/`. Ikut diunggah saat deploy.

## Kontrol presentasi

← / → / spasi: pindah slide · M: daftar slide · L: mode laporan · F: layar penuh · Home/End: slide pertama/terakhir.
Buka `/#laporan` untuk langsung masuk ke mode laporan.

## Animasi transisi

Ada 9 efek transisi yang bergantian setiap pindah slide: pesawat kertas, lingkaran (iris), tirai garis, kubus 3D, mozaik ubin, sapuan diagonal, roket, zoom tembus, dan pintu geser. Isi tiap slide juga muncul dengan gaya berbeda (naik, dari kiri/kanan, zoom, putar, turun). Nomor di bilah bawah bisa diklik untuk lompat ke slide mana pun.
