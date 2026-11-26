import test from 'node:test';
import assert from 'node:assert/strict';

import { getKanaPool } from '../js/data/kana.js';
import { getConfusables } from '../js/data/confusables.js';
import {
  sanitizeStats,
  getItemLevel,
  getItemWeight,
  parseProgressBackup,
} from '../js/stats.js';
import {
  checkRomajiAnswer,
  buildChoices,
  weightedSample,
  createQuizSession,
  summarizeQuiz,
} from '../js/quiz.js';

test('checkRomajiAnswer menerima variasi Hepburn dan Kunrei', () => {
  assert.equal(checkRomajiAnswer('shi', { char: 'し', romaji: 'shi' }), true);
  assert.equal(checkRomajiAnswer('SI', { char: 'し', romaji: 'shi' }), true);
  assert.equal(checkRomajiAnswer('chi', { char: 'ち', romaji: 'chi' }), true);
  assert.equal(checkRomajiAnswer(' ti ', { char: 'ち', romaji: 'chi' }), true);
  assert.equal(checkRomajiAnswer('tsu', { char: 'つ', romaji: 'tsu' }), true);
  assert.equal(checkRomajiAnswer('tu', { char: 'つ', romaji: 'tsu' }), true);
  assert.equal(checkRomajiAnswer('fu', { char: 'ふ', romaji: 'fu' }), true);
  assert.equal(checkRomajiAnswer('hu', { char: 'ふ', romaji: 'fu' }), true);
  assert.equal(checkRomajiAnswer('ji', { char: 'じ', romaji: 'ji' }), true);
  assert.equal(checkRomajiAnswer('zi', { char: 'じ', romaji: 'ji' }), true);
  assert.equal(checkRomajiAnswer('wo', { char: 'を', romaji: 'wo' }), true);
  assert.equal(checkRomajiAnswer('o', { char: 'を', romaji: 'wo' }), true);
  assert.equal(checkRomajiAnswer('di', { char: 'ぢ', romaji: 'ji' }), true);
  assert.equal(checkRomajiAnswer('ka', { char: 'ち', romaji: 'chi' }), false);
  assert.equal(checkRomajiAnswer('', { char: 'あ', romaji: 'a' }), false);
});

test('getConfusables mengembalikan huruf mirip untuk katakana dan hiragana', () => {
  assert.ok(getConfusables('katakana', 'シ').includes('ツ'));
  assert.ok(getConfusables('katakana', 'ソ').includes('ン'));
  assert.ok(getConfusables('hiragana', 'ぬ').includes('め'));
  assert.ok(getConfusables('hiragana', 'ね').includes('れ'));
  assert.ok(getConfusables('hiragana', 'る').includes('ろ'));
});

test('buildChoices selalu menghasilkan 4 pilihan unik tanpa romaji ganda', () => {
  // Kelompok YA hanya punya 3 huruf — harus melengkapi ke 4 pilihan dari aksara sama.
  const yaPool = getKanaPool('hiragana', ['ya']);
  const choices = buildChoices(yaPool[0], yaPool, 'hiragana', 4);
  assert.equal(choices.length, 4);
  assert.equal(new Set(choices.map((c) => c.char)).size, 4);
  assert.equal(new Set(choices.map((c) => c.romaji)).size, 4);
  assert.ok(choices.some((c) => c.char === yaPool[0].char));

  // Kelompok ZA + DA punya じ dan ぢ (sama-sama romaji 'ji') — tidak boleh muncul bersamaan.
  const voicedPool = getKanaPool('hiragana', ['za', 'da']);
  const jiItem = voicedPool.find((k) => k.char === 'じ');
  for (let i = 0; i < 20; i++) {
    const opts = buildChoices(jiItem, voicedPool, 'hiragana', 4);
    assert.equal(opts.filter((o) => o.romaji === 'ji').length, 1);
  }
});

test('weightedSample memunculkan huruf yang sering salah lebih sering', () => {
  const taPool = getKanaPool('hiragana', ['ta']);
  const stats = {
    version: 1,
    items: {
      'た': { correct: 5, wrong: 0, lastTimeMs: 1000, lastSeen: '2026-11-26T00:00:00Z' },
      'ち': { correct: 1, wrong: 4, lastTimeMs: 3200, lastSeen: '2026-11-26T00:00:00Z' },
      'つ': { correct: 5, wrong: 0, lastTimeMs: 1000, lastSeen: '2026-11-26T00:00:00Z' },
      'て': { correct: 5, wrong: 0, lastTimeMs: 1000, lastSeen: '2026-11-26T00:00:00Z' },
      'と': { correct: 5, wrong: 0, lastTimeMs: 1000, lastSeen: '2026-11-26T00:00:00Z' },
    },
  };

  // Deterministic LCG PRNG
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const draws = weightedSample(taPool, 400, (k) => getItemWeight(stats.items[k.char]), rng);
  const counts = Object.fromEntries(taPool.map((k) => [k.char, 0]));
  for (const item of draws) counts[item.char] += 1;

  // ち harus muncul paling sering dan jauh di atas rata-rata (80)
  assert.ok(counts['ち'] > 140, `Expected ち > 140, got ${counts['ち']}`);
  for (const other of ['た', 'つ', 'て', 'と']) {
    assert.ok(counts['ち'] > counts[other], `Expected ち (${counts['ち']}) > ${other} (${counts[other]})`);
  }
});

test('sanitizeStats dan parseProgressBackup aman terhadap data rusak', () => {
  assert.deepEqual(sanitizeStats(null), { version: 1, items: {} });
  assert.deepEqual(sanitizeStats({ items: { 'あ': { correct: -5, wrong: 'x' } } }), { version: 1, items: {} });

  const bad = parseProgressBackup('{not-json');
  assert.equal(bad.ok, false);

  const valid = parseProgressBackup(
    JSON.stringify({
      format: 'kana-reader-progress',
      version: 1,
      stats: { version: 1, items: { 'ち': { correct: 2, wrong: 1, lastTimeMs: 1800, lastSeen: '2026-11-26T00:00:00Z' } } },
    }),
  );
  assert.equal(valid.ok, true);
  assert.equal(valid.itemCount, 1);
  assert.equal(valid.stats.items['ち'].wrong, 1);
});

test('getItemLevel dan summarizeQuiz menghitung status dan ringkasan', () => {
  assert.equal(getItemLevel(null), 'unseen');
  assert.equal(getItemLevel({ correct: 1, wrong: 2, lastTimeMs: 2000 }), 'weak');
  assert.equal(getItemLevel({ correct: 1, wrong: 0, lastTimeMs: 1200 }), 'learning');
  assert.equal(getItemLevel({ correct: 4, wrong: 0, lastTimeMs: 1200 }), 'strong');

  const taPool = getKanaPool('hiragana', ['ta']);
  const session = createQuizSession({ pool: taPool, script: 'hiragana', count: 6, direction: 'mix' });
  assert.equal(session.length, 6);
  assert.deepEqual(
    session.slice(0, 3).map((q) => q.direction),
    ['kana-to-romaji', 'romaji-to-kana', 'audio-to-kana'],
  );

  const summary = summarizeQuiz([
    { item: taPool[0], correct: true, timeMs: 1000 },
    { item: taPool[1], correct: false, timeMs: 2000 },
    { item: taPool[1], correct: false, timeMs: 3000 },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.correct, 1);
  assert.equal(summary.accuracy, 33);
  assert.equal(summary.avgTimeMs, 2000);
  assert.equal(summary.missed.length, 1);
  assert.equal(summary.missed[0].wrongCount, 2);
});
