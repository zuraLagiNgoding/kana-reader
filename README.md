# Kana Reader

Latihan membaca Hiragana & Katakana dengan konsep seperti Iqro: pilih kelompok huruf, baca, klik untuk mendengar pelafalannya.

## Menjalankan

Aplikasi memakai ES Modules, jadi harus dibuka lewat server lokal (bukan `file://`):

```bash
# pilih salah satu
python -m http.server 8000
npx serve .
```

Lalu buka <http://localhost:8000>.

> Tailwind dimuat lewat Play CDN (`cdn.tailwindcss.com`) sehingga tidak perlu build step. Untuk produksi, sebaiknya ganti dengan Tailwind CLI agar CSS di-generate statis.

## Fitur

Ada tiga jenis latihan: **Huruf** (Character Practice), **Kata** (Word Practice), dan **Quiz** (Active Recall).

### Latihan Huruf

- **Huruf**: Hiragana / Katakana.
- **Kelompok**: A, KA, SA, TA, NA, HA, MA, YA, RA, WA + dakuten (GA, ZA, DA, BA, PA). Bisa pilih banyak sekaligus atau semua.
- **Mode**
  - *Grid* — semua huruf dalam kisi.
  - *Single* — satu huruf besar; navigasi tombol ← → (keyboard juga), Spasi untuk memutar audio.
  - *Kombinasi* — gabungan 2–3 huruf acak (ん tidak di awal).
- **Jumlah**: 10 / 20 / 30 / Unlimited.
  - Grid: Unlimited = semua huruf dari kelompok terpilih.
  - Single: Unlimited = acak terus tanpa batas.
  - Kombinasi: Unlimited = 30 kombinasi + tombol "Tambah kombinasi".
  - Jika jumlah > huruf yang tersedia, huruf diulang merata (tidak ada huruf sama yang bersebelahan di sambungan putaran).
- **Latihan**: klik huruf untuk audio, Shuffle, toggle Romaji (default tersembunyi), kembali ke kelompok (tombol Back browser/HP juga berfungsi).

### Latihan Kata

- Menampilkan kosakata Jepang asli yang **seluruh hurufnya** berasal dari kelompok terpilih (mis. pilih A + KA → かお, えき, あかい, …). Kata yang mengandung huruf lain tidak pernah ditampilkan.
- Hiragana memakai kosakata asli Jepang; Katakana memakai kata yang memang lazim ditulis dengan Katakana (kata serapan, nama negara, hewan). Saat ini 349 kata Hiragana + 90 kata Katakana.
- Kata yang membutuhkan ー atau huruf kecil (っ, ゃ, ァ, …) belum dimasukkan karena huruf tersebut tidak termasuk kelompok mana pun.
- Jumlah: 10 / 20 / 30 / Unlimited (= semua kata yang tersedia). Kata tidak diulang; bila jumlah melebihi kata yang tersedia, semuanya ditampilkan disertai pemberitahuan.
- Bila kosakata untuk kelompok terpilih sedikit (< 10), halaman pengaturan memberi tahu dan menyarankan kelompok yang paling banyak menambah kata (bisa diklik langsung).
- Klik kata untuk mendengar pelafalannya. Romaji dan arti disembunyikan secara default, masing-masing punya tombol sendiri.

### Mode Quiz

- Tiga arah soal (bisa dipilih *Campuran* atau satu arah saja):
  - *Ketik* — lihat huruf, ketik romajinya (menerima variasi Hepburn & Kunrei: `shi/si`, `chi/ti`, `tsu/tu`, `fu/hu`, `ji/zi`, `wo/o`).
  - *Pilih* — lihat romaji, pilih huruf dari 4 opsi.
  - *Audio* — dengar pelafalan, pilih huruf dari 4 opsi.
- Opsi pengecoh memprioritaskan huruf yang mirip bentuk/bunyinya (シ/ツ, ソ/ン, ぬ/め, ね/れ/わ, る/ろ, さ/ち, は/ほ, dll.) dan huruf dari kelompok terpilih.
- Feedback langsung: benar → hijau & lanjut otomatis; salah → tampilkan jawaban, putar audio, tekan Enter untuk lanjut.
- Akhir sesi menampilkan skor, waktu rata-rata per soal, daftar huruf yang salah (bisa diklik untuk mendengar), serta tombol **Ulangi yang salah**.
- Statistik per huruf (benar, salah, waktu jawab, terakhir dilihat) disimpan di LocalStorage terpisah (`kana-reader.stats.v1`). Huruf yang sering salah atau lambat dijawab muncul lebih sering (weighted random).

### Tabel

Tombol **Tabel** di halaman pengaturan (atau buka `#tabel`) menampilkan chart Hiragana, Katakana, dan 95 kanji dasar (setara N5, dikelompokkan per tema).

- Klik huruf untuk mendengar pelafalannya (kanji memakai suara perangkat bila tersedia).
- Warna halus per sel menampilkan tingkat penguasaan berdasarkan statistik Quiz (*Belum / Lemah / Belajar / Kuat*).
- Klik label baris (mis. **TA**) untuk **Mode Fokus**: baris itu tampil besar, bisa diputar semua, diacak, dan berpindah baris dengan ← →. Tersedia tombol *Latihan baris ini* dan *Quiz baris ini*.
- Toggle Romaji / Bacaan / Arti untuk menguji hafalan.

### Preferensi & Backup Progress

- Jenis latihan, aksara, kelompok, mode/arah quiz, jumlah, romaji, dan arti disimpan di LocalStorage (`kana-reader.prefs.v1`).
- Tersedia tombol **Export JSON** dan **Import JSON** di halaman pengaturan untuk mencadangkan atau memulihkan progress belajar.

## Audio

Audio pelafalan **sudah disertakan di website**, jadi pengguna tidak perlu memasang suara apa pun di perangkatnya:

- `audio/<romaji>.mp3` — 69 suku kata (±840 KB)
- `audio/words/<romaji>.mp3` — satu file per kata (±5 MB; hanya kata yang sedang tampil yang dimuat)

- Diputar via Web Audio API; hening di awal/akhir tiap file dipotong otomatis sehingga mode Kombinasi terdengar menyambung (mis. か + さ → "kasa").
- Hiragana & Katakana memakai file yang sama (bunyinya sama); ぢ/づ memakai `ji`/`zu`.
- File audio dimuat lebih awal saat latihan dimulai, jadi klik pertama langsung berbunyi.
- Urutan cadangan: file bawaan → suara Jepang perangkat (Web Speech API, `ja-JP`) → untuk kata: gabungan audio per suku kata → bila semua gagal, romaji ditampilkan lewat notifikasi singkat.

### Membuat ulang file audio

File dibuat dengan `tools/generate-audio.py` (suara `ja-JP-NanamiNeural` via [edge-tts](https://github.com/rany2/edge-tts)). Daftar suku kata dan kata dibaca langsung dari `js/data/kana.js` dan `js/data/words.js`, jadi setelah menambah data cukup jalankan:

```bash
pip install edge-tts
python tools/generate-audio.py          # hanya membuat file yang belum ada
python tools/generate-audio.py --force  # buat ulang semua
```

> Catatan lisensi: edge-tts memakai layanan TTS online Microsoft. Untuk penggunaan komersial/publik, pertimbangkan mengganti file di `audio/` dengan rekaman sendiri atau engine berlisensi jelas (mis. VOICEVOX dengan kredit). Cukup pertahankan nama file `<romaji>.mp3`.

## Struktur

```
index.html            Kerangka halaman (setup & latihan)
audio/                File pelafalan per suku kata (<romaji>.mp3)
tools/                Skrip development (generate audio, validasi kosakata)
css/styles.css        Komponen kecil (segmented, chip, kartu, toast)
js/
  app.js              Entry point: state, navigasi, wiring modul
  config.js           Opsi mode/jumlah/script + default preferensi
  storage.js          Load/save preferensi (LocalStorage, tervalidasi)
  stats.js            Statistik per huruf, bobot weighted random, backup JSON
  quiz.js             Logika murni Mode Quiz (soal, pengecoh, cek romaji, ringkasan)
  audio/index.js      Fasad audio: file bawaan → suara perangkat → pesan fallback
  audio/player.js     Pemutar file audio (Web Audio API, potong hening, urutan suku kata)
  audio/speech.js     Cadangan Web Speech API (ja-JP)
  randomizer.js       shuffle, sample, pickOne, makeCombinations (generik)
  data/kana.js        Data kelompok Kana + helper (getKanaPool, joinRomaji)
  data/confusables.js Daftar huruf mirip bentuk/bunyi + variasi romaji Hepburn/Kunrei
  data/words.js       Database kosakata (kana, romaji, arti, kategori)
  data/kanji.js       Kanji dasar per baris tema (arti, onyomi, kunyomi)
  words.js            Logic Word Practice: filter kata per kelompok, saran kelompok
  views/setup.js      Halaman pengaturan & backup progress
  views/practice.js   Halaman latihan (Grid / Single / Kombinasi / Kata)
  views/quiz.js       Halaman Quiz (ketik romaji, pilih huruf, audio, ringkasan)
  views/chart.js      Halaman tabel Hiragana / Katakana / Kanji + Mode Fokus per baris
  ui/toast.js         Notifikasi singkat
tests/                Unit test (`node --test`)
```

Menambah kelompok baru (mis. yōon きゃ/キャ): tambahkan entri di `KANA_GROUPS` dan, bila perlu, kategori baru di `CATEGORIES` pada `js/data/kana.js`. UI akan otomatis menampilkannya.

## Menambah kosakata

1. Tambahkan entri di `js/data/words.js` (bagian `hiragana` atau `katakana`):
   ```js
   { kana: 'ねこ', romaji: 'neko', meaning: 'kucing', category: 'hewan' },
   ```
2. Validasi: `node tools/validate-words.mjs` — memeriksa huruf (harus ada di data Kana), kecocokan romaji, kata ganda, dan nama file audio.
3. Buat audionya: `python tools/generate-audio.py`.

Kata otomatis muncul untuk kombinasi kelompok yang sesuai; tidak perlu mengubah kode lain.

