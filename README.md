# FR Livery Extractor

Ekstrak livery body & window dari replay FR Legends (.dat) jadi teks siap tempel di menu impor livery.

## Cara dapat APK
1. Upload semua isi folder ini ke repo GitHub baru (termasuk folder `.github`).
2. Buka tab **Actions** → workflow **Build APK** jalan otomatis (atau klik *Run workflow*).
3. Setelah hijau, buka run-nya → **Artifacts** → unduh `FR-Livery-Extractor-APK` (zip berisi `app-debug.apk`).
4. Ekstrak zip, install APK di HP (izinkan "install dari sumber tidak dikenal").

## Versi online
Repo → **Settings → Pages → Source: GitHub Actions**. Setelah workflow **Deploy web** selesai, aplikasinya
bisa dibuka di `https://USERNAME.github.io/NAMA-REPO/` dan bisa di-"Add to Home screen" (jalan offline setelah dibuka sekali).

## Isi hasil
Per mobil: livery body & window (format sama dengan export game), plus detail mobil dalam bahasa Indonesia: pemilik, model, mesin & kit, velg, cat, dan daftar part (body, interior, rem, suspensi, dll) lengkap dengan nama prefab aslinya. Kalau livery disimpan sebagai gambar di replay (JPEG 1024 / PNG 512), gambarnya ikut ditampilkan.

## Pakai
Pilih file replay → hasil tampil per mobil (body & window) → **Salin** → tempel di menu impor livery game.
