# Kabuzen Rumah AI

Website katalog produk Kabuzen (aplikasi, LMS, buku, video) di Vercel.

## Susunan

| Bagian | Isi |
|---|---|
| `index.html` | Beranda. Data semua produk ada di blok `<script type="application/json" id="site-data">`. |
| `aplikasi/<slug>.html` | Halaman per aplikasi, alamatnya `/aplikasi/<slug>`. **Dibuat otomatis**, jangan diedit manual. |
| `buku/<slug>.html` | Halaman per buku, alamatnya `/buku/<slug>`. **Dibuat otomatis.** |
| `animasi/<slug>.html` | Halaman per animasi, alamatnya `/animasi/<slug>`, dengan pemutar video dan pilihan versi 9:16/16:9. **Dibuat otomatis.** |
| `apps/<slug>.html` | Berkas aplikasinya sendiri (versi demo). |
| `buku/contoh/*.pdf` | Halaman contoh buku. |
| `video/*.mp4` | Video promosi (720×1280). |
| `img/` | Gambar: sampul buku, tangkapan layar aplikasi, sampul video, logo. |
| `tools/build.py` | Pembangun halaman produk, sitemap, dan pemindah gambar. |
| `assets/kz.js` | Log kunjungan anonim dan asisten katalog (tombol "Cari produk"). Dimuat di beranda, halaman produk, dan AppCentre. |
| `data/katalog.json` | Data ringkas untuk asisten katalog. **Dibuat otomatis** oleh `tools/build.py`. |
| `appcentre.html` | Halaman `/appcentre`: tools pihak lain (tautan afiliasi). Isinya dibaca dari tabel `apps` di Supabase proyek `Digital-app-centre`; tautan menu muncul sendiri bila sudah ada isinya. |
| `log.html` | Halaman `/log`: dasbor log kunjungan untuk admin (masuk dengan akun admin AppCentre). Data di tabel `site_visits` pada proyek Supabase yang sama. |

## Menambah atau mengubah produk

1. Tambahkan atau ubah entri di blok `site-data` pada `index.html` (`apps`, `books`, `animations`, `videos`).
   Video animasi masuk ke `animations`, bukan `videos` (`videos` khusus video promosi).
   Gambar boleh ditulis sebagai data URI; langkah 2 akan memindahkannya ke `img/`.
2. Jalankan dari akar repositori:

   ```
   python3 tools/build.py
   ```

   Skrip ini memindahkan gambar ke `img/`, membuat ulang `aplikasi/*.html`, `buku/*.html`,
   `sitemap.xml`, dan `robots.txt`.
3. Commit semua perubahan (termasuk berkas baru di `img/`, `aplikasi/`, `buku/`) lalu push ke `main`.

Slug diambil dari `id`: `app-kasir-umkm` → `/aplikasi/kasir-umkm`, `b-buku-sigma` → `/buku/buku-sigma`.

## Domain

Alamat situs di halaman produk dan sitemap diambil dari variabel `SITE` di `tools/build.py`
(bisa juga lewat variabel lingkungan `KABUZEN_SITE`). Setelah domain sendiri tersambung,
ubah nilai itu lalu jalankan ulang `tools/build.py`.

## Entri animasi (`animations`)

```json
{"id": "an-<slug>", "title": "...", "kind": "Video animasi 2D | Video animasi 3D | Animasi interaktif",
 "year": 2026, "date": "2026-11-15", "duration": 214, "desc": "...", "audience": "...",
 "highlights": ["isi adegan 1", "..."], "cover": "/img/... atau data URI",
 "versions": [{"label": "16:9", "note": "Paparan · 3:34", "url": "/video/x-16x9.mp4"},
              {"label": "9:16", "note": "Shorts & Reels · 2:15", "url": "/video/x-9x16.mp4"}],
 "app": "app-<slug> (bila ada versi interaktif di apps/)", "related": ["b-<buku>", "app-<aplikasi>"]}
```

Animasi interaktif cukup diisi `app` tanpa `versions`; halamannya menampilkan tombol untuk membuka versi demo.

## Harga dan pembayaran

- `price`: teks harga yang tampil (mis. `Rp 79.000`, atau `Rp 249.000 · Institusi Rp 4,9 jt/tahun`).
- `priceIdr`: angka harga individu (atau lisensi bila individu gratis), dipakai untuk data terstruktur `offers` di halaman produk.
- `checkout`: tautan pembayaran (Mayar/Midtrans, harus `https://`). Bila diisi, tombol menjadi **Bayar sekarang** dan WhatsApp jadi tombol kedua; bila kosong, tombol **Beli sekarang** membuka jendela pembayaran (lihat di bawah).
- Jendela pembayaran ada di `assets/bayar.js` (dimuat di beranda, halaman produk, dan SIGMA Pro). Alurnya: transfer ke BCA 2710738699 a.n. Mustikasari Damajanti, tulis nomor HP, lalu tombol membuka WhatsApp 0811 810 2019 dengan pesan terisi (produk, nominal, nomor HP) dan pembeli melampirkan bukti transfer.
  Nominal diambil dari teks `price`: `Rp 199.000 · Institusi Rp 3,5 jt/tahun` menjadi dua pilihan (Individu, Institusi per tahun). Tombol apa pun bisa memakai jendela ini dengan atribut `data-bayar="aplikasi “Nama”" data-harga="Rp 99.000"`; alamat yang diakhiri `#beli` membukanya langsung (dipakai tombol beli di versi demo).
  Setelah nomor HP diisi, jendela menampilkan kode QR berisi tautan WhatsApp 0811 810 2019 dengan pesan terisi (produk, harga, "Sudah transfer ke: BCA ...", nomor HP pembeli, "(Bukti transfer saya lampirkan)"), sama dengan pesan tombol Kirim bukti. Tombol **Simpan kode QR** mengunduh PNG berisi kode QR dan rinciannya dalam teks. Kode QR dibuat di browser dengan `assets/qrcode.js` (qrcode-generator, MIT), tanpa layanan luar, dan baru dimuat saat dibutuhkan.
  Halaman produk berbayar (`aplikasi/`, `buku/`, dan detail aplikasi di beranda) juga menampilkan kartu **Bayar cepat dengan kode QR** tanpa perlu menekan Beli: wadah `<div data-bayar-qr="aplikasi “Nama”" data-harga="Rp 99.000"></div>` diisi otomatis oleh `assets/bayar.js` (dibuat `tools/build.py`).
  Rekening dan nomor WhatsApp ada di `PAY` di awal `assets/bayar.js`. Untuk QRIS, simpan gambar QR di `img/site/qris.webp` lalu isi `PAY.qris`.
- Daftar harga sumber: Sheet "Usulan Harga Produk KABUZEN".
