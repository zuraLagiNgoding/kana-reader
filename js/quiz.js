// Logika murni Mode Quiz (tanpa DOM) agar mudah diuji.

import { KANA_GROUPS, getKanaPool } from './data/kana.js';
import { getConfusables, ROMAJI_VARIANTS, CHAR_ROMAJI_VARIANTS } from './data/confusables.js';
import { shuffle } from './randomizer.js';
import { getItemWeight } from './stats.js';

export const QUESTION_DIRECTIONS = ['kana-to-romaji', 'romaji-to-kana', 'audio-to-kana'];

/**
 * Daftar jawaban romaji yang diterima untuk satu item kana.
 * Mendukung variasi Hepburn & Kunrei (shi/si, chi/ti, tsu/tu, fu/hu, ji/zi, wo/o).
 */
export function acceptedRomaji(item) {
  const base = ROMAJI_VARIANTS[item.romaji] ?? [item.romaji];
  const extra = CHAR_ROMAJI_VARIANTS[item.char] ?? [];
  return [...new Set([...base, ...extra])];
}

/** Periksa apakah input pengguna cocok dengan romaji huruf. */
export function checkRomajiAnswer(input, item) {
  const normalized = String(input ?? '').trim().toLowerCase();
  if (!normalized) return false;
  return acceptedRomaji(item).includes(normalized);
}

/** Pilih satu item dari `pool` berdasarkan bobot (hindari `excludeChar` bila memungkinkan). */
export function pickWeightedItem(pool, getWeight, excludeChar = null, rng = Math.random) {
  if (!pool.length) return null;
  const candidates = pool.length > 1 && excludeChar ? pool.filter((k) => k.char !== excludeChar) : pool;
  const weights = candidates.map((k) => Math.max(0.05, Number(getWeight(k)) || 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let r = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    r -= weights[i];
    if (r <= 0) return candidates[i];
  }
  return candidates[candidates.length - 1];
}

/**
 * Ambil `count` item dari `pool` dengan probabilitas berbobot.
 * Tidak ada huruf sama yang muncul berurutan selama `pool.length > 1`.
 */
export function weightedSample(pool, count, getWeight, rng = Math.random) {
  if (!pool.length || count <= 0) return [];
  const out = [];
  for (let i = 0; i < count; i++) {
    const prevChar = out.length ? out[out.length - 1].char : null;
    out.push(pickWeightedItem(pool, getWeight, prevChar, rng));
  }
  return out;
}

const ALL_KANA_BY_SCRIPT = {
  hiragana: getKanaPool('hiragana', KANA_GROUPS.map((g) => g.id)),
  katakana: getKanaPool('katakana', KANA_GROUPS.map((g) => g.id)),
};

/**
 * Susun 4 pilihan jawaban (1 benar + 3 pengecoh).
 * Prioritas pengecoh:
 *   1. Huruf yang mirip bentuk/bunyinya di dalam kelompok terpilih
 *   2. Huruf lain dari kelompok terpilih
 *   3. Huruf mirip dari seluruh aksara yang sama (berguna bila kelompok < 4 huruf, mis. YA/WA)
 *   4. Huruf acak lain dari aksara yang sama
 * Tidak memasukkan dua huruf dengan romaji yang sama (mis. じ dan ぢ) agar tidak ambigu.
 */
export function buildChoices(target, pool, script, count = 4) {
  const chosen = [target];
  const usedChars = new Set([target.char]);
  const usedRomaji = new Set([target.romaji]);

  const tryAdd = (items) => {
    for (const item of shuffle(items)) {
      if (chosen.length >= count) break;
      if (usedChars.has(item.char) || usedRomaji.has(item.romaji)) continue;
      chosen.push(item);
      usedChars.add(item.char);
      usedRomaji.add(item.romaji);
    }
  };

  const confusableSet = new Set(getConfusables(script, target.char));
  const allScript = ALL_KANA_BY_SCRIPT[script] ?? pool;

  tryAdd(pool.filter((k) => confusableSet.has(k.char)));
  tryAdd(pool);
  tryAdd(allScript.filter((k) => confusableSet.has(k.char)));
  tryAdd(allScript);

  return shuffle(chosen);
}

/**
 * Buat satu objek soal quiz.
 */
export function createQuestion({ target, pool, script, direction }) {
  const dir =
    direction === 'mix'
      ? QUESTION_DIRECTIONS[Math.floor(Math.random() * QUESTION_DIRECTIONS.length)]
      : direction;
  return {
    target,
    direction: dir,
    choices: dir === 'kana-to-romaji' ? null : buildChoices(target, pool, script, 4),
  };
}

/**
 * Buat daftar soal untuk satu sesi Quiz.
 * @param {{pool: object[], script: string, count: number, direction?: string, stats?: object, rng?: () => number}} opts
 */
export function createQuizSession({ pool, script, count, direction = 'mix', stats = null, rng = Math.random }) {
  const getWeight = (k) => getItemWeight(stats?.items?.[k.char] ?? null);
  const targets = weightedSample(pool, count, getWeight, rng);
  return targets.map((target, idx) => {
    const dir =
      direction === 'mix'
        ? QUESTION_DIRECTIONS[idx % QUESTION_DIRECTIONS.length]
        : direction;
    return createQuestion({ target, pool, script, direction: dir });
  });
}

/** Hitung ringkasan akhir sesi quiz. */
export function summarizeQuiz(results) {
  const total = results.length;
  const correct = results.filter((r) => r.correct).length;
  const accuracy = total ? Math.round((correct / total) * 100) : 0;
  const avgTimeMs = total ? Math.round(results.reduce((s, r) => s + r.timeMs, 0) / total) : 0;

  const missedMap = new Map();
  for (const r of results) {
    if (r.correct) continue;
    const prev = missedMap.get(r.item.char);
    if (prev) prev.wrongCount += 1;
    else missedMap.set(r.item.char, { item: r.item, wrongCount: 1 });
  }

  return {
    total,
    correct,
    accuracy,
    avgTimeMs,
    missed: [...missedMap.values()],
  };
}
