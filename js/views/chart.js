// Halaman Tabel: chart Hiragana / Katakana (gojūon) dan Kanji dasar.
// Klik label baris untuk masuk Mode Fokus: hanya baris itu yang ditampilkan besar,
// bisa diputar satu per satu, diacak, disembunyikan bacaannya, lalu dilatih atau di-quiz.

import { KANA_GROUPS } from '../data/kana.js';
import { KANJI_ROWS, KANJI_COUNT, kanjiSpeechText } from '../data/kanji.js';
import { shuffle } from '../randomizer.js';
import { loadStats, getItemLevel } from '../stats.js';
import * as audio from '../audio/index.js';
import { showToast } from '../ui/toast.js';

const TABS = [
  { value: 'hiragana', label: 'Hiragana', sample: 'あ' },
  { value: 'katakana', label: 'Katakana', sample: 'ア' },
  { value: 'kanji', label: 'Kanji', sample: '漢' },
];

const VOWELS = ['a', 'i', 'u', 'e', 'o'];
const PLAY_GAP_MS = 450;

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Kolom vokal untuk satu romaji (shi → i, tsu → u, wo → o). */
const vowelIndex = (romaji) => VOWELS.indexOf(romaji.at(-1));

/**
 * Baris tampilan Kana. Kelompok WA dipecah jadi WA (わ を) dan N (ん)
 * supaya ん tidak menumpang di kolom vokal yang salah.
 * @returns {{id: string, label: string, groupId: string, items: object[]}[]}
 */
function kanaRows(script) {
  const idx = script === 'katakana' ? 1 : 0;
  const toItem = ([hira, kata, romaji]) => {
    const char = idx ? kata : hira;
    return { text: char, sub: romaji, keys: [romaji], speak: char, romaji };
  };
  return KANA_GROUPS.flatMap((g) => {
    const items = g.kana.map(toItem);
    if (g.id !== 'wa') return [{ id: g.id, label: g.label, groupId: g.id, category: g.category, items }];
    return [
      { id: 'wa', label: 'WA', groupId: 'wa', category: g.category, items: items.filter((k) => k.romaji !== 'n') },
      { id: 'n', label: 'N', groupId: 'wa', category: g.category, items: items.filter((k) => k.romaji === 'n') },
    ];
  });
}

function kanjiRows() {
  return KANJI_ROWS.map((r) => ({
    id: r.id,
    label: r.label,
    items: r.kanji.map((k) => ({
      text: k[0],
      meaning: k[1],
      on: k[2],
      kun: k[3],
      keys: [],
      speak: kanjiSpeechText(k),
      romaji: [k[3], k[2]].filter(Boolean).join(' / '),
    })),
  }));
}

function kanaCell(item, stats, size = 'chart-cell') {
  const stat = stats?.items?.[item.text] ?? null;
  const mastery = getItemLevel(stat);
  const titleAttr = stat ? ` title="${stat.correct} benar · ${stat.wrong} salah"` : '';
  return `<button type="button" class="kana-card ${size}" data-mastery="${mastery}" data-speak="${escapeHtml(item.speak)}"
      data-audio="${item.keys.join(' ')}" data-romaji-text="${escapeHtml(item.romaji)}" aria-label="Putar ${escapeHtml(item.text)}"${titleAttr}>
    <span class="kana jp">${escapeHtml(item.text)}</span>
    <span class="romaji">${escapeHtml(item.sub)}</span>
  </button>`;
}

function kanjiCell(item, big = false) {
  const readings = [item.on && `<span class="jp">${escapeHtml(item.on)}</span>`, item.kun && `<span class="jp">${escapeHtml(item.kun)}</span>`]
    .filter(Boolean)
    .join('');
  return `<button type="button" class="kana-card ${big ? 'kanji-cell-big' : 'kanji-cell'}" data-speak="${escapeHtml(item.speak)}"
      data-audio="" data-romaji-text="${escapeHtml(item.romaji)}" aria-label="Putar ${escapeHtml(item.text)}">
    <span class="kana jp">${escapeHtml(item.text)}</span>
    <span class="meaning">${escapeHtml(item.meaning)}</span>
    <span class="romaji kanji-readings">${readings}</span>
  </button>`;
}

const rowButton = (row, extra = '') =>
  `<button type="button" class="row-label" data-focus="${row.id}" title="Fokus baris ${escapeHtml(row.label)}"${extra}>${escapeHtml(row.label)}</button>`;

/**
 * @param {{root: HTMLElement, onBack: () => void, onPractice: (patch: object) => void, onQuiz: (patch: object) => void}} deps
 */
export function createChartView({ root, onBack, onPractice, onQuiz }) {
  const $ = (sel) => root.querySelector(sel);
  const tabsEl = $('#chart-tabs');
  const content = $('#chart-content');
  const romajiBtn = $('#chart-romaji-btn');
  const meaningBtn = $('#chart-meaning-btn');

  let tab = 'hiragana';
  let rows = [];
  let focusIndex = -1; // -1 = tabel penuh
  let focusOrder = null; // urutan item di Mode Fokus (bisa diacak)
  let showRomaji = true;
  let showMeaning = true;
  let active = false;
  let playToken = 0;

  tabsEl.innerHTML = TABS.map(
    (t) => `<button type="button" data-tab="${t.value}" aria-pressed="false"><span class="jp mr-1.5">${t.sample}</span>${t.label}</button>`,
  ).join('');

  const isKanji = () => tab === 'kanji';

  function syncToggles() {
    content.dataset.romaji = showRomaji ? 'on' : 'off';
    content.dataset.meaning = showMeaning ? 'on' : 'off';
    romajiBtn.setAttribute('aria-pressed', String(showRomaji));
    meaningBtn.setAttribute('aria-pressed', String(showMeaning));
    romajiBtn.querySelector('span:last-child').textContent = isKanji() ? 'Bacaan' : 'Romaji';
    meaningBtn.hidden = !isKanji();
  }

  // ---------- Tabel penuh ----------
  function renderKanaTable() {
    const stats = loadStats();
    const hasStats = rows.some((r) => r.items.some((item) => stats.items[item.text]));
    const legend = hasStats
      ? `<div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
          <span class="inline-flex items-center gap-1.5"><span class="mastery-dot" data-mastery="unseen"></span>Belum</span>
          <span class="inline-flex items-center gap-1.5"><span class="mastery-dot" data-mastery="weak"></span>Lemah</span>
          <span class="inline-flex items-center gap-1.5"><span class="mastery-dot" data-mastery="learning"></span>Belajar</span>
          <span class="inline-flex items-center gap-1.5"><span class="mastery-dot" data-mastery="strong"></span>Kuat</span>
        </div>`
      : '';

    const header = `<div class="chart-row chart-head" aria-hidden="true"><span></span>${VOWELS.map((v) => `<span>${v}</span>`).join('')}</div>`;
    let lastCategory = null;
    const body = rows
      .map((row) => {
        const cells = Array(5).fill('<span class="chart-empty"></span>');
        row.items.forEach((item, i) => {
          // ん tidak punya vokal: taruh di kolom pertama.
          const col = item.romaji === 'n' ? 0 : vowelIndex(item.romaji);
          cells[col >= 0 ? col : i] = kanaCell(item, stats);
        });
        const divider =
          row.category !== lastCategory && lastCategory !== null
            ? '<p class="chart-divider">Dakuten &amp; Handakuten</p>'
            : '';
        lastCategory = row.category;
        return `${divider}<div class="chart-row">${rowButton(row)}${cells.join('')}</div>`;
      })
      .join('');
    return `<p class="mb-3 text-xs text-stone-400">Klik label baris (mis. <b>TA</b>) untuk fokus menghafal satu baris. Klik huruf untuk mendengar.</p>
      ${legend}
      <div class="space-y-2">${header}${body}</div>`;
  }

  function renderKanjiTable() {
    return `<p class="mb-4 text-xs text-stone-400">${KANJI_COUNT} kanji dasar (setara N5). Klik nama baris untuk fokus menghafal.</p>
      <div class="space-y-5">${rows
        .map(
          (row) => `<div>
            ${rowButton(row, ' data-wide')}
            <div class="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">${row.items.map((k) => kanjiCell(k)).join('')}</div>
          </div>`,
        )
        .join('')}</div>`;
  }

  // ---------- Mode Fokus ----------
  function renderFocus() {
    const stats = isKanji() ? null : loadStats();
    const row = rows[focusIndex];
    const items = focusOrder ?? row.items;
    const cards = isKanji()
      ? `<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">${items.map((k) => kanjiCell(k, true)).join('')}</div>`
      : `<div class="focus-kana-grid">${items.map((k) => kanaCell(k, stats, 'aspect-square text-5xl sm:text-7xl')).join('')}</div>`;

    return `<div class="focus-panel">
      <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <button type="button" class="btn btn-icon" data-action="focus-prev" aria-label="Baris sebelumnya" ${focusIndex === 0 ? 'disabled' : ''}>
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div class="min-w-[6rem] text-center">
            <p class="label">Fokus baris</p>
            <p class="text-lg font-semibold">${escapeHtml(row.label)}</p>
          </div>
          <button type="button" class="btn btn-icon" data-action="focus-next" aria-label="Baris berikutnya" ${focusIndex === rows.length - 1 ? 'disabled' : ''}>
            <svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
          </button>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn" data-action="play-row">▶ Putar semua</button>
          <button type="button" class="btn" data-action="shuffle-row">Acak</button>
          ${isKanji() ? '' : '<button type="button" class="btn" data-action="practice-row">Latihan baris ini</button>'}
          ${isKanji() ? '' : '<button type="button" class="btn btn-primary" data-action="quiz-row">Quiz baris ini</button>'}
          <button type="button" class="btn" data-action="unfocus">Tabel penuh</button>
        </div>
      </div>
      ${cards}
      <p class="mt-5 text-center text-xs text-stone-400">Tip: sembunyikan ${isKanji() ? 'bacaan/arti' : 'romaji'}, tebak dalam hati, lalu klik untuk mengecek.
        <span class="hidden sm:inline">← → pindah baris · Spasi putar semua · Esc kembali ke tabel</span></p>
    </div>`;
  }

  function render() {
    stopPlayback();
    tabsEl.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tab === tab)));
    syncToggles();
    if (focusIndex >= 0) content.innerHTML = renderFocus();
    else content.innerHTML = isKanji() ? renderKanjiTable() : renderKanaTable();

    content.classList.remove('fade-in');
    void content.offsetWidth;
    content.classList.add('fade-in');
  }

  function setTab(next) {
    tab = next;
    rows = isKanji() ? kanjiRows() : kanaRows(tab);
    focusIndex = -1;
    focusOrder = null;
    if (!isKanji()) audio.preload(rows.flatMap((r) => r.items.flatMap((k) => k.keys)));
    render();
  }

  function focusRow(index) {
    if (index < 0 || index >= rows.length) return;
    focusIndex = index;
    focusOrder = null;
    render();
    window.scrollTo(0, 0);
  }

  // ---------- Audio ----------
  function stopPlayback() {
    playToken += 1;
    audio.stop();
    content.querySelectorAll('.is-playing').forEach((c) => c.classList.remove('is-playing'));
  }

  async function play(el, { quiet = false } = {}) {
    content.querySelectorAll('.is-playing').forEach((c) => c.classList.remove('is-playing'));
    el.classList.add('is-playing');
    const keys = el.dataset.audio ? el.dataset.audio.split(' ') : [];
    const result = await audio.play(keys, el.dataset.speak);
    el.classList.remove('is-playing');
    if (!result.ok && !quiet) {
      const reason = audio.AUDIO_MESSAGES[result.reason] ?? 'audio tidak tersedia';
      showToast(`${el.dataset.speak} = ${el.dataset.romajiText} · ${reason}`);
    }
    return result.ok;
  }

  async function playRow() {
    stopPlayback();
    const token = playToken;
    for (const el of content.querySelectorAll('.focus-panel [data-speak]')) {
      if (token !== playToken) return;
      const ok = await play(el, { quiet: true });
      if (token !== playToken) return;
      if (!ok) {
        showToast('Audio tidak tersedia di perangkat ini');
        return;
      }
      await new Promise((r) => setTimeout(r, PLAY_GAP_MS));
    }
  }

  // ---------- Events ----------
  root.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) return setTab(tabBtn.dataset.tab);

    const focusBtn = e.target.closest('[data-focus]');
    if (focusBtn) return focusRow(rows.findIndex((r) => r.id === focusBtn.dataset.focus));

    const cardEl = e.target.closest('[data-speak]');
    if (cardEl) {
      stopPlayback();
      play(cardEl);
      return;
    }

    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'back') onBack();
    else if (action === 'focus-prev') focusRow(focusIndex - 1);
    else if (action === 'focus-next') focusRow(focusIndex + 1);
    else if (action === 'unfocus') {
      focusIndex = -1;
      render();
    } else if (action === 'shuffle-row') {
      focusOrder = shuffle(rows[focusIndex].items);
      render();
    } else if (action === 'play-row') playRow();
    else if (action === 'practice-row') {
      onPractice({ practice: 'character', script: tab, groups: [rows[focusIndex].groupId] });
    } else if (action === 'quiz-row') {
      onQuiz({ practice: 'quiz', script: tab, groups: [rows[focusIndex].groupId] });
    } else if (action === 'chart-toggle-romaji') {
      showRomaji = !showRomaji;
      syncToggles();
    } else if (action === 'chart-toggle-meaning') {
      showMeaning = !showMeaning;
      syncToggles();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!active || focusIndex < 0 || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      focusRow(focusIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      focusRow(focusIndex - 1);
    } else if (e.key === 'Escape') {
      focusIndex = -1;
      render();
    } else if (e.key === ' ' && !e.target.closest?.('button, a, input, select, textarea')) {
      e.preventDefault();
      playRow();
    }
  });

  // ---------- API ----------
  function start({ script }) {
    active = true;
    if (!rows.length) setTab(script === 'katakana' ? 'katakana' : 'hiragana');
    else render();
  }

  function stop() {
    active = false;
    stopPlayback();
  }

  return { start, stop };
}
