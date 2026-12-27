# THE CRAZY CHEF — Three.js Prototype 0.1

Prototype browser 3D FPP untuk iPhone/Safari. Ini adalah migrasi awal dari paket Unity yang diberikan, bukan build final atau aplikasi native.

## Menjalankan

Memerlukan Node.js pada komputer atau lingkungan cloud:

```bash
npm install
npm run dev
```

Untuk build web: `npm run build`. Hasil produksi ada di `dist/`.

## Struktur

- `src/main.js`: scene 3D, kontrol sentuh, interaksi stasiun, simulasi kompor, UI.
- `src/rules.js`: profil rasa, evaluasi hidangan, aturan karier, data bahan/level.
- `src/style.css`: HUD responsif dan safe-area iPhone.

## Aturan yang dipertahankan dari paket Unity

- Level 0 penjara; level 1–5 Warung sampai Bintang 5.
- 3 teguran memicu demosi; mode penjara tidak memberikan penalti karier dan menawarkan kontrak setelah 10 porsi.
- Toksisitas 40 atau lebih, terlalu pedas, dan hidangan hambar bersifat fatal.
- Rasa: umami, pedas, asin, manis, kematangan, toksisitas.
- Ambang reaksi: Perfect >=85, Good >=60, selain itu Poor.
- Nilai level, resep, dan angka balancing masih prototipe dan perlu playtest.

## Kontrol prototipe

- Joystick kiri: bergerak.
- Geser kanan: melihat.
- Ketuk bahan/stasiun: membuka interaksi.
- Talenan: Potong atau swipe ke bawah.
- Kompor: API +, aduk, balik (swipe ke atas).
- Sajikan: tombol SAJIKAN.

## Status dan batasan

- Dunia 3D saat ini menggunakan primitive prosedural; belum ada model karakter, animasi tangan, audio, efek visual, NPC pelanggan, resep lengkap, atau lima interior restoran.
- Pemotongan saat ini berupa progres gameplay, belum benar-benar membelah mesh 3D.
- Penyimpanan karier menggunakan localStorage sebagai prototipe; pindah ke IndexedDB dengan migrasi dan backup sebelum rilis.
- PWA/offline perlu diuji pada hosting HTTPS. Native iOS/Android memerlukan tahap packaging tersendiri.
- Three.js versi package dikunci di `package.json`; update dan audit dependency sebelum rilis.

## Deploy gratis dari iPhone (GitHub Pages)

1. Buat repository GitHub baru bernama `the-crazy-chef` melalui Safari.
2. Ekstrak ZIP ini di aplikasi Files jika memungkinkan, lalu unggah isi folder proyek (termasuk `.github/workflows/deploy.yml`) ke repository. Jangan unggah folder ZIP sebagai satu file.
3. Pada repository, buka **Settings → Pages** dan pilih **GitHub Actions** sebagai Build and deployment source.
4. Buka tab **Actions**. Tunggu workflow `Build and deploy THE CRAZY CHEF` selesai dengan status hijau.
5. URL game akan muncul pada deployment GitHub Pages, biasanya `https://USERNAME.github.io/the-crazy-chef/`.

Catatan: GitHub Pages/Actions menyediakan jalur hosting dan build web gratis sesuai batas pemakaian akun. Workflow ini membangun situs web, bukan APK atau aplikasi native. Jika upload folder tersembunyi `.github` sulit dari iPhone, gunakan tampilan desktop Safari atau unggah file workflow secara terpisah lewat GitHub web editor.
