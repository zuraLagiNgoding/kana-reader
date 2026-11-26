// Kanji dasar (setara JLPT N5), dikelompokkan per tema supaya bisa dihafal per baris.
// Setiap entri: [kanji, arti, onyomi (katakana), kunyomi (hiragana; okurigana dalam kurung)].
// Bacaan kosong ditulis ''. Untuk menambah baris, cukup tambahkan objek di KANJI_ROWS.

export const KANJI_ROWS = [
  { id: 'angka-1', label: 'Angka 1–5', kanji: [
    ['一', 'satu', 'イチ・イツ', 'ひと(つ)'],
    ['二', 'dua', 'ニ', 'ふた(つ)'],
    ['三', 'tiga', 'サン', 'みっ(つ)'],
    ['四', 'empat', 'シ', 'よん・よ(っつ)'],
    ['五', 'lima', 'ゴ', 'いつ(つ)'],
  ] },
  { id: 'angka-2', label: 'Angka 6–10', kanji: [
    ['六', 'enam', 'ロク', 'むっ(つ)'],
    ['七', 'tujuh', 'シチ', 'なな(つ)'],
    ['八', 'delapan', 'ハチ', 'やっ(つ)'],
    ['九', 'sembilan', 'キュウ・ク', 'ここの(つ)'],
    ['十', 'sepuluh', 'ジュウ', 'とお'],
  ] },
  { id: 'angka-3', label: 'Angka besar & uang', kanji: [
    ['百', 'seratus', 'ヒャク', ''],
    ['千', 'seribu', 'セン', 'ち'],
    ['万', 'sepuluh ribu', 'マン・バン', ''],
    ['円', 'yen; lingkaran', 'エン', 'まる(い)'],
  ] },
  { id: 'waktu-1', label: 'Waktu', kanji: [
    ['日', 'hari; matahari', 'ニチ・ジツ', 'ひ・か'],
    ['月', 'bulan', 'ゲツ・ガツ', 'つき'],
    ['年', 'tahun', 'ネン', 'とし'],
    ['時', 'jam; waktu', 'ジ', 'とき'],
    ['分', 'menit; bagian', 'ブン・フン', 'わ(かる)'],
  ] },
  { id: 'waktu-2', label: 'Waktu (lanjutan)', kanji: [
    ['半', 'setengah', 'ハン', 'なか(ば)'],
    ['今', 'sekarang', 'コン', 'いま'],
    ['午', 'tengah hari', 'ゴ', ''],
    ['前', 'depan; sebelum', 'ゼン', 'まえ'],
    ['後', 'belakang; sesudah', 'ゴ・コウ', 'うし(ろ)・あと'],
    ['週', 'minggu (pekan)', 'シュウ', ''],
    ['毎', 'setiap', 'マイ', ''],
    ['何', 'apa', 'カ', 'なに・なん'],
  ] },
  { id: 'posisi', label: 'Posisi', kanji: [
    ['上', 'atas', 'ジョウ', 'うえ・あ(がる)'],
    ['下', 'bawah', 'カ・ゲ', 'した・さ(がる)'],
    ['左', 'kiri', 'サ', 'ひだり'],
    ['右', 'kanan', 'ウ・ユウ', 'みぎ'],
    ['中', 'tengah; dalam', 'チュウ', 'なか'],
    ['外', 'luar', 'ガイ', 'そと'],
  ] },
  { id: 'arah', label: 'Mata angin', kanji: [
    ['東', 'timur', 'トウ', 'ひがし'],
    ['西', 'barat', 'セイ・サイ', 'にし'],
    ['南', 'selatan', 'ナン', 'みなみ'],
    ['北', 'utara', 'ホク', 'きた'],
  ] },
  { id: 'orang', label: 'Orang', kanji: [
    ['人', 'orang', 'ジン・ニン', 'ひと'],
    ['男', 'laki-laki', 'ダン・ナン', 'おとこ'],
    ['女', 'perempuan', 'ジョ', 'おんな'],
    ['子', 'anak', 'シ', 'こ'],
  ] },
  { id: 'keluarga', label: 'Keluarga & teman', kanji: [
    ['父', 'ayah', 'フ', 'ちち'],
    ['母', 'ibu', 'ボ', 'はは'],
    ['友', 'teman', 'ユウ', 'とも'],
    ['名', 'nama', 'メイ・ミョウ', 'な'],
  ] },
  { id: 'sekolah', label: 'Sekolah', kanji: [
    ['先', 'lebih dulu', 'セン', 'さき'],
    ['生', 'hidup; lahir', 'セイ・ショウ', 'い(きる)・う(まれる)'],
    ['学', 'belajar', 'ガク', 'まな(ぶ)'],
    ['校', 'sekolah', 'コウ', ''],
    ['本', 'buku; asal', 'ホン', 'もと'],
    ['語', 'bahasa', 'ゴ', 'かた(る)'],
    ['国', 'negara', 'コク', 'くに'],
  ] },
  { id: 'sifat-1', label: 'Sifat 1', kanji: [
    ['大', 'besar', 'ダイ・タイ', 'おお(きい)'],
    ['小', 'kecil', 'ショウ', 'ちい(さい)・こ'],
    ['長', 'panjang', 'チョウ', 'なが(い)'],
    ['高', 'tinggi; mahal', 'コウ', 'たか(い)'],
    ['安', 'murah; tenang', 'アン', 'やす(い)'],
  ] },
  { id: 'sifat-2', label: 'Sifat 2', kanji: [
    ['新', 'baru', 'シン', 'あたら(しい)'],
    ['古', 'lama; tua', 'コ', 'ふる(い)'],
    ['多', 'banyak', 'タ', 'おお(い)'],
    ['少', 'sedikit', 'ショウ', 'すく(ない)・すこ(し)'],
    ['白', 'putih', 'ハク', 'しろ'],
  ] },
  { id: 'alam', label: 'Alam', kanji: [
    ['山', 'gunung', 'サン', 'やま'],
    ['川', 'sungai', 'セン', 'かわ'],
    ['天', 'langit', 'テン', 'あめ'],
    ['気', 'semangat; udara', 'キ・ケ', ''],
    ['雨', 'hujan', 'ウ', 'あめ'],
    ['花', 'bunga', 'カ', 'はな'],
  ] },
  { id: 'elemen', label: 'Elemen (nama hari)', kanji: [
    ['火', 'api', 'カ', 'ひ'],
    ['水', 'air', 'スイ', 'みず'],
    ['木', 'pohon', 'モク・ボク', 'き'],
    ['金', 'emas; uang', 'キン・コン', 'かね'],
    ['土', 'tanah', 'ド・ト', 'つち'],
  ] },
  { id: 'tempat', label: 'Tempat & benda', kanji: [
    ['電', 'listrik', 'デン', ''],
    ['車', 'mobil', 'シャ', 'くるま'],
    ['駅', 'stasiun', 'エキ', ''],
    ['道', 'jalan', 'ドウ', 'みち'],
    ['店', 'toko', 'テン', 'みせ'],
    ['社', 'perusahaan; kuil', 'シャ', 'やしろ'],
  ] },
  { id: 'kerja-1', label: 'Kata kerja: gerak', kanji: [
    ['入', 'masuk', 'ニュウ', 'はい(る)・い(れる)'],
    ['出', 'keluar', 'シュツ', 'で(る)・だ(す)'],
    ['行', 'pergi', 'コウ・ギョウ', 'い(く)'],
    ['来', 'datang', 'ライ', 'く(る)'],
    ['立', 'berdiri', 'リツ', 'た(つ)'],
    ['休', 'istirahat', 'キュウ', 'やす(む)'],
  ] },
  { id: 'kerja-2', label: 'Kata kerja: indra & bahasa', kanji: [
    ['見', 'melihat', 'ケン', 'み(る)'],
    ['聞', 'mendengar', 'ブン', 'き(く)'],
    ['読', 'membaca', 'ドク', 'よ(む)'],
    ['書', 'menulis', 'ショ', 'か(く)'],
    ['話', 'berbicara', 'ワ', 'はな(す)'],
    ['言', 'berkata', 'ゲン・ゴン', 'い(う)'],
  ] },
  { id: 'kerja-3', label: 'Kata kerja: sehari-hari', kanji: [
    ['食', 'makan', 'ショク', 'た(べる)'],
    ['飲', 'minum', 'イン', 'の(む)'],
    ['買', 'membeli', 'バイ', 'か(う)'],
    ['会', 'bertemu', 'カイ', 'あ(う)'],
  ] },
];

export const KANJI_COUNT = KANJI_ROWS.reduce((n, r) => n + r.kanji.length, 0);

/** Teks untuk diucapkan (Web Speech): kunyomi pertama tanpa kurung, atau onyomi pertama. */
export function kanjiSpeechText([, , on, kun]) {
  const first = (s) => s.split('・')[0].replace(/[()]/g, '');
  return kun ? first(kun) : first(on);
}
