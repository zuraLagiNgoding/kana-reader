# Brief: Kana Reader → Alat belajar Jepang 0 sampai N3

> Untuk agent AI (Antigravity) yang akan melanjutkan pengembangan. Baca seluruh brief dan `README.md` sebelum mengubah kode.

## Tujuan

Pemilik app (satu orang, penutur bahasa Indonesia) mau belajar bahasa Jepang dari nol sampai JLPT N3 secepat mungkin. App ini harus jadi **alat latihan harian** yang memaksa *active recall* dan *spaced repetition*, bukan cuma bahan bacaan.

Target N3 sebagai acuan: ±3.700 kosakata, ±650 kanji, ±200 pola grammar.

## Kondisi sekarang

- Static web app, **vanilla JS (ES Modules), tanpa build step**. Tailwind lewat Play CDN. Dijalankan dengan `python -m http.server 8000`.
- Seluruh UI berbahasa Indonesia. Arti kata/kanji juga bahasa Indonesia.
- Fitur yang sudah ada:
  - **Latihan Huruf** (Grid / Single / Kombinasi) per kelompok gojūon.
  - **Latihan Kata**: 349 kata hiragana + 90 kata katakana, hanya memakai huruf dari kelompok terpilih.
  - **Tabel** (`#tabel`, `js/views/chart.js`): chart Hiragana, Katakana, dan 95 kanji dasar (`js/data/kanji.js`). Klik label baris untuk *Mode Fokus*: baris tampil besar, ← → pindah baris, putar semua, acak, sembunyikan romaji/bacaan/arti, dan tombol "Latihan baris ini".
  - Audio mp3 bawaan per suku kata dan per kata (edge-tts), dengan cadangan Web Speech API.
- Preferensi disimpan di LocalStorage (`kana-reader.prefs.v1`, divalidasi di `js/storage.js`).
- Belum ada: quiz/input jawaban, skor, statistik, SRS, yōon, っ kecil, ー, kalimat, grammar.

## Aturan kerja (wajib)

1. **Pertahankan arsitektur**: tanpa framework, tanpa bundler, tanpa dependency npm di runtime. Modul kecil per tanggung jawab, ikuti pola `createXView({ root, ... })` yang mengembalikan `{ start, stop }` / `{ update }`.
2. Data konten ada di `js/data/*.js`. Logic tidak boleh hard-code konten.
3. Semua state belajar (progress, SRS) disimpan di LocalStorage **dengan key baru yang terpisah** dari prefs, ada versi (`.v1`), dan divalidasi saat dimuat. Data yang rusak tidak boleh bikin app crash.
4. Sediakan **Export/Import progress (JSON)**. Kalau LocalStorage terhapus, progress berbulan-bulan hilang.
5. Mobile-first. Dipakai sebagian besar di HP; target sentuh minimal 44px.
6. Navigasi pakai hash (`#latihan`, `#tabel`, dst.). Tombol Back browser/HP harus konsisten. Lihat `js/app.js`.
7. Setiap kata baru harus lolos `node tools/validate-words.mjs`. Update validator kalau format data berubah. Audio baru dibuat dengan `python tools/generate-audio.py`.
8. Akurasi konten itu kritis: bacaan, arti, dan romaji yang salah akan ikut terhafal. Kalau ragu soal sebuah entri, tandai dengan `// TODO: verifikasi`, jangan menebak.
9. Update `README.md` setiap menambah fitur.

## Roadmap (kerjakan berurutan)

### Fase 1: Active recall untuk kana (prioritas tertinggi)

**1a. Mode Quiz** (jenis latihan baru di samping "Huruf" dan "Kata")
- Tiga arah soal: *huruf → ketik romaji*, *romaji → pilih huruf (4 opsi)*, *audio → pilih huruf (4 opsi)*.
- Opsi pengecoh diambil dari huruf yang mirip bentuk/bunyinya (シ/ツ, ソ/ン, ぬ/め, ね/れ/わ, る/ろ, さ/ち, は/ほ) dan dari kelompok terpilih.
- Input romaji menerima variasi Hepburn/Kunrei: `shi/si`, `chi/ti`, `tsu/tu`, `fu/hu`, `ji/zi`, `wo/o`.
- Feedback langsung: benar → hijau, lanjut otomatis; salah → tampilkan jawaban dan putar audio. Tekan Enter untuk lanjut.
- Akhir sesi: skor, waktu rata-rata per soal, daftar huruf yang salah, tombol "Ulangi yang salah".
- Bisa dimulai dari Tabel: tambahkan tombol "Quiz baris ini" di Mode Fokus `chart.js`.

**1b. Statistik per huruf**
- Simpan per item: jumlah benar, jumlah salah, waktu jawab terakhir, tanggal terakhir dilihat.
- Huruf yang sering salah atau lambat dijawab muncul lebih sering (weighted random).
- Tampilkan di Tabel sebagai warna halus per sel (belum dipelajari / lemah / kuat).

**Selesai kalau**: bisa menjalankan quiz 20 soal dari baris TA, salah di ち, dan ち terlihat lebih sering muncul di sesi berikutnya. Statistik tetap ada setelah reload.

### Fase 2: Lengkapi kana
- **Yōon**: きゃ きゅ きょ … ぴゃ ぴゅ ぴょ (33 kombinasi × 2 aksara). Tambahkan sebagai kategori baru di `KANA_GROUPS` (`js/data/kana.js`), dan sebagai bagian baru di Tabel.
- **っ kecil (sokuon)** dan **ー (chōonpu)**: tambahkan ke data dan aturan romaji (`きって` → `kitte`, `コーヒー` → `koohii`). Update `joinRomaji`, validator, dan aturan filter kata di `js/words.js`.
- Katakana tambahan untuk kata serapan: ティ, ファ, フィ, ウィ, ジェ, ヴ, dst.
- Tambah kosakata yang selama ini tertahan karena butuh っ/ー/yōon.

**Selesai kalau**: Tabel menampilkan yōon, dan Latihan Kata memuat kata seperti きって, がっこう, コーヒー, しゃしん.

### Fase 3: Spaced Repetition (SRS)
- Algoritma: **FSRS** (lebih baik) atau SM-2 (lebih sederhana). Implementasi sendiri dalam satu modul `js/srs.js` yang murni (tanpa DOM) supaya mudah dites.
- Kartu = kana, kata, dan nanti kanji. Penilaian 4 tombol: Lupa / Sulit / Bisa / Mudah.
- Halaman **Beranda**: "Review hari ini: N kartu", "Kartu baru hari ini: M" (batas harian bisa diatur, default 10), streak harian, progress per level.
- Kartu baru otomatis masuk dari item yang sudah lulus Quiz di Fase 1.
- Tambahkan unit test sederhana untuk `srs.js` (jalan dengan `node --test`).

**Selesai kalau**: review harian bisa dikerjakan dalam 10–15 menit, interval bertambah setelah jawaban benar, dan kembali pendek setelah "Lupa".

### Fase 4: Kosakata & kanji per level JLPT
- Struktur data baru `js/data/vocab/n5.js`, `n4.js`, `n3.js`: `{ kanji, kana, romaji, meaning, pos, level, example? }`.
- Sumber data terbuka: **JMdict** (kamus), **KANJIDIC2** (kanji), **Tatoeba** (kalimat). Semuanya CC BY-SA, jadi **wajib** tambahkan halaman/section kredit lisensi. Terjemahan Indonesia boleh dibuat, tapi tandai mana yang perlu dicek manual.
- Perluas `js/data/kanji.js` dari 95 kanji (N5) ke N4 dan N3, dengan format baris tematik yang sama supaya Mode Fokus di Tabel tetap jalan. Tambahkan filter level di tab Kanji.
- Kartu kata menampilkan kanji + furigana (`<ruby>`), dengan toggle furigana.
- Pertimbangkan memecah data per level dan memuatnya dengan dynamic `import()` agar halaman awal tetap ringan.

### Fase 5: Kalimat, grammar, listening
- Kalimat contoh per kata (Tatoeba), dengan audio TTS dan terjemahan Indonesia.
- Kartu grammar N5–N3: pola, penjelasan singkat bahasa Indonesia, 2–3 contoh, dan quiz isi-titik (cloze).
- Mode listening: audio kalimat diputar, user memilih arti yang benar.

### Nice to have
- Urutan goresan (stroke order) dari **KanjiVG** (CC BY-SA 3.0) di Mode Fokus, dengan animasi.
- Latihan menulis di canvas (cukup dicocokkan dengan mata sendiri).
- PWA (manifest + service worker) supaya bisa dipasang di HP dan dipakai offline, termasuk cache audio.
- Ganti Tailwind Play CDN dengan CSS statis untuk produksi.

## Yang JANGAN dilakukan
- Jangan migrasi ke React/Vue/Next atau menambah build step tanpa diminta.
- Jangan menghapus atau mengganti format `KANA_GROUPS`, `WORDS`, `KANJI_ROWS` secara breaking. Perluas saja.
- Jangan memakai data/aset dari aplikasi komersial (WaniKani, Bunpro, Duolingo, dll.).
- Jangan menyimpan progress di server/pihak ketiga. Semuanya lokal.

## Cara verifikasi setiap fase
1. `python -m http.server 8000`, buka `http://localhost:8000`.
2. Uji di lebar 390px (HP) dan desktop.
3. Uji tombol Back browser di setiap halaman baru.
4. Reload: preferensi dan progress harus tetap ada.
5. `node tools/validate-words.mjs` lolos.
6. Console browser bersih dari error.
