// Halaman Quiz: active recall kana (ketik romaji, pilih huruf, tebak audio).

import { getKanaPool } from '../data/kana.js';
import {
  QUESTION_DIRECTIONS,
  checkRomajiAnswer,
  pickWeightedItem,
  createQuestion,
  createQuizSession,
  summarizeQuiz,
} from '../quiz.js';
import { loadStats, recordResult, getItemWeight } from '../stats.js';
import * as audio from '../audio/index.js';
import { showToast } from '../ui/toast.js';

const AUTO_ADVANCE_MS = 650;

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function formatSeconds(ms) {
  return (ms / 1000).toFixed(1).replace('.', ',') + ' dtk';
}

/**
 * @param {{root: HTMLElement, onBack: () => void}} deps
 */
export function createQuizView({ root, onBack }) {
  const $ = (sel) => root.querySelector(sel);
  const content = $('#quiz-content');
  const progressText = $('#quiz-progress-text');
  const scoreBadge = $('#quiz-score');
  const finishBtn = $('#quiz-finish-btn');
  const progressBar = $('#quiz-progress-bar');
  const progressFill = $('#quiz-progress-fill');

  let settings = null;
  let pool = [];
  let sessionPool = []; // pool aktif (bisa subset "Ulangi yang salah")
  let questions = [];
  let index = 0;
  let results = [];
  let endless = false;
  let answered = false;
  let questionStartedAt = 0;
  let autoTimer = null;
  let active = false;
  let finished = false;
  let isRetryWrong = false;

  function clearAutoTimer() {
    if (autoTimer) {
      clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function nextDirection(idx) {
    const dir = settings.quizDirection ?? 'mix';
    return dir === 'mix' ? QUESTION_DIRECTIONS[idx % QUESTION_DIRECTIONS.length] : dir;
  }

  function makeNextEndlessQuestion() {
    const stats = loadStats();
    const prevChar = questions.length ? questions[questions.length - 1].target.char : null;
    const target = pickWeightedItem(sessionPool, (k) => getItemWeight(stats.items[k.char] ?? null), prevChar);
    return createQuestion({
      target,
      pool: sessionPool,
      script: settings.script,
      direction: nextDirection(questions.length),
    });
  }

  function startSession(targetPool, { retryWrong = false } = {}) {
    clearAutoTimer();
    audio.stop();
    sessionPool = targetPool;
    isRetryWrong = retryWrong;
    results = [];
    index = 0;
    answered = false;
    finished = false;

    const count = retryWrong
      ? Math.max(targetPool.length, Math.min(targetPool.length * 2, 20))
      : settings.count === 'unlimited'
        ? null
        : settings.count;

    endless = count == null;
    if (endless) {
      questions = [makeNextEndlessQuestion()];
    } else {
      questions = createQuizSession({
        pool: sessionPool,
        script: settings.script,
        count,
        direction: settings.quizDirection ?? 'mix',
        stats: loadStats(),
      });
    }

    audio.preload(sessionPool.map((k) => k.romaji));
    renderQuestion();
  }

  function updateHeader() {
    const correctCount = results.filter((r) => r.correct).length;
    if (finished) {
      progressText.textContent = 'Hasil Quiz';
      scoreBadge.textContent = `${correctCount} / ${results.length}`;
      finishBtn.hidden = true;
      progressBar.hidden = true;
      return;
    }

    progressText.textContent = endless ? `Soal ${index + 1}` : `${index + 1} / ${questions.length}`;
    scoreBadge.textContent = `✓ ${correctCount}`;
    finishBtn.hidden = !endless || results.length === 0;
    progressBar.hidden = endless;
    if (!endless && questions.length) {
      const pct = Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100);
      progressFill.style.width = `${pct}%`;
    }
  }

  async function playKana(item, btnEl = null) {
    if (btnEl) btnEl.classList.add('is-playing');
    const result = await audio.play([item.romaji], item.char);
    if (btnEl) btnEl.classList.remove('is-playing');
    if (!result.ok) {
      const reason = audio.AUDIO_MESSAGES[result.reason] ?? 'audio tidak tersedia';
      showToast(`${item.char} = ${item.romaji} · ${reason}`);
    }
  }

  function renderQuestion() {
    clearAutoTimer();
    answered = false;
    const q = questions[index];
    if (!q) return renderSummary();

    updateHeader();
    questionStartedAt = performance.now();

    let promptHtml = '';
    let inputHtml = '';

    if (q.direction === 'kana-to-romaji') {
      promptHtml = `
        <p class="quiz-prompt-label">Ketik romaji huruf ini</p>
        <div class="quiz-prompt-card">
          <span class="jp text-[6.5rem] sm:text-[8rem] leading-none">${escapeHtml(q.target.char)}</span>
        </div>`;
      inputHtml = `
        <form id="quiz-form" class="mt-6 flex w-full max-w-sm gap-2" autocomplete="off">
          <input id="quiz-input" type="text" class="quiz-input" placeholder="Ketik romaji..."
            autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" inputmode="latin"
            aria-label="Ketik romaji" />
          <button type="submit" id="quiz-submit-btn" class="btn btn-primary min-h-[48px] px-5">Cek</button>
        </form>`;
    } else if (q.direction === 'romaji-to-kana') {
      promptHtml = `
        <p class="quiz-prompt-label">Pilih huruf yang sesuai</p>
        <div class="quiz-prompt-card">
          <span class="text-5xl sm:text-6xl font-semibold tracking-wide">${escapeHtml(q.target.romaji)}</span>
        </div>`;
      inputHtml = renderChoicesHtml(q.choices);
    } else {
      promptHtml = `
        <p class="quiz-prompt-label">Dengar audio, lalu pilih hurufnya</p>
        <button type="button" id="quiz-audio-btn" class="quiz-audio-card" data-action="replay-audio" aria-label="Putar ulang audio">
          <svg viewBox="0 0 24 24" class="h-12 w-12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
            <path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>
          </svg>
          <span class="text-sm font-medium text-stone-500">Putar ulang</span>
        </button>`;
      inputHtml = renderChoicesHtml(q.choices);
    }

    content.innerHTML = `
      <div class="flex flex-col items-center">
        ${isRetryWrong ? '<p class="mb-3 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 border border-amber-200">Mengulangi huruf yang salah</p>' : ''}
        ${promptHtml}
        ${inputHtml}
        <div id="quiz-feedback" class="quiz-feedback mt-5" aria-live="polite"></div>
      </div>`;

    content.classList.remove('fade-in');
    void content.offsetWidth;
    content.classList.add('fade-in');

    if (q.direction === 'kana-to-romaji') {
      const input = $('#quiz-input');
      if (input) input.focus();
    } else if (q.direction === 'audio-to-kana') {
      const audioBtn = $('#quiz-audio-btn');
      playKana(q.target, audioBtn);
    }
  }

  function renderChoicesHtml(choices) {
    return `<div class="mt-6 grid w-full max-w-sm grid-cols-2 gap-3">
      ${choices
        .map(
          (c, i) => `
          <button type="button" class="quiz-option" data-choice="${escapeHtml(c.char)}" data-index="${i}">
            <span class="quiz-option-key" aria-hidden="true">${i + 1}</span>
            <span class="jp text-4xl sm:text-5xl leading-none">${escapeHtml(c.char)}</span>
          </button>`,
        )
        .join('')}
    </div>`;
  }

  function handleAnswer(isCorrect, { chosenChar = null } = {}) {
    if (answered || finished) return;
    answered = true;
    const q = questions[index];
    const timeMs = Math.max(50, Math.round(performance.now() - questionStartedAt));

    recordResult(q.target.char, { correct: isCorrect, timeMs });
    results.push({ item: q.target, correct: isCorrect, timeMs, direction: q.direction });
    updateHeader();

    const feedbackEl = $('#quiz-feedback');

    if (q.direction === 'kana-to-romaji') {
      const input = $('#quiz-input');
      const submitBtn = $('#quiz-submit-btn');
      if (input) {
        input.readOnly = true;
        input.classList.add(isCorrect ? 'is-correct' : 'is-wrong');
      }
      if (submitBtn) submitBtn.disabled = true;
    } else {
      content.querySelectorAll('[data-choice]').forEach((btn) => {
        btn.disabled = true;
        if (btn.dataset.choice === q.target.char) btn.classList.add('is-correct');
        else if (!isCorrect && btn.dataset.choice === chosenChar) btn.classList.add('is-wrong');
      });
    }

    if (isCorrect) {
      feedbackEl.innerHTML = `<p class="text-sm font-semibold text-emerald-700">✓ Benar! <span class="font-normal text-stone-500">${escapeHtml(q.target.char)} (${escapeHtml(q.target.romaji)})</span></p>`;
      autoTimer = setTimeout(advance, AUTO_ADVANCE_MS);
    } else {
      feedbackEl.innerHTML = `
        <div class="flex flex-col items-center gap-3">
          <p class="text-sm font-semibold text-rose-700">
            ✗ Kurang tepat · Jawaban: <span class="jp text-lg text-stone-900">${escapeHtml(q.target.char)}</span> (${escapeHtml(q.target.romaji)})
          </p>
          <div class="flex gap-2">
            <button type="button" class="btn min-h-[44px]" data-action="replay-audio">▶ Putar audio</button>
            <button type="button" class="btn btn-primary min-h-[44px]" data-action="next-question">Lanjut →</button>
          </div>
          <p class="hidden text-xs text-stone-400 sm:block">Tekan Enter untuk lanjut</p>
        </div>`;
      playKana(q.target);
    }
  }

  function advance() {
    clearAutoTimer();
    audio.stop();
    if (finished) return;
    if (endless) {
      index += 1;
      questions.push(makeNextEndlessQuestion());
      renderQuestion();
      return;
    }
    if (index + 1 < questions.length) {
      index += 1;
      renderQuestion();
    } else {
      renderSummary();
    }
  }

  function renderSummary() {
    clearAutoTimer();
    audio.stop();
    finished = true;
    updateHeader();

    const summary = summarizeQuiz(results);
    const missedHtml = summary.missed.length
      ? `<div class="mt-6 w-full max-w-md text-left">
          <p class="label mb-2">Perlu diulang (${summary.missed.length} huruf)</p>
          <p class="mb-3 text-xs text-stone-400">Klik huruf untuk mendengar pelafalannya.</p>
          <div class="grid grid-cols-3 sm:grid-cols-4 gap-2">
            ${summary.missed
              .map(
                ({ item, wrongCount }) => `
                <button type="button" class="kana-card py-3 px-2" data-speak-char="${escapeHtml(item.char)}" data-speak-romaji="${escapeHtml(item.romaji)}">
                  <span class="kana jp text-3xl">${escapeHtml(item.char)}</span>
                  <span class="text-xs text-stone-500">${escapeHtml(item.romaji)}</span>
                  <span class="text-[11px] font-medium text-rose-600">${wrongCount}× salah</span>
                </button>`,
              )
              .join('')}
          </div>
        </div>`
      : `<p class="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Sempurna! Tidak ada huruf yang salah di sesi ini.
        </p>`;

    content.innerHTML = `
      <div class="flex flex-col items-center text-center py-2">
        <p class="label">Skor Sesi</p>
        <p class="mt-2 text-5xl font-semibold tracking-tight tabular-nums">${summary.correct} <span class="text-2xl font-normal text-stone-400">/ ${summary.total}</span></p>
        <div class="mt-3 flex flex-wrap justify-center gap-3 text-sm text-stone-500">
          <span class="rounded-full bg-stone-100 px-3 py-1 font-medium text-stone-700">${summary.accuracy}% benar</span>
          <span class="rounded-full bg-stone-100 px-3 py-1 tabular-nums">Rata-rata ${formatSeconds(summary.avgTimeMs)} / soal</span>
        </div>

        ${missedHtml}

        <div class="mt-8 flex flex-wrap justify-center gap-2">
          ${summary.missed.length ? '<button type="button" class="btn btn-primary min-h-[44px]" data-action="retry-wrong">Ulangi yang salah</button>' : ''}
          <button type="button" class="btn ${summary.missed.length ? '' : 'btn-primary'} min-h-[44px]" data-action="restart-quiz">Quiz lagi</button>
          <button type="button" class="btn min-h-[44px]" data-action="back">Kembali</button>
        </div>
      </div>`;

    content.classList.remove('fade-in');
    void content.offsetWidth;
    content.classList.add('fade-in');
  }

  // ---------- Events ----------
  root.addEventListener('submit', (e) => {
    if (e.target.id !== 'quiz-form') return;
    e.preventDefault();
    if (answered) return;
    const input = $('#quiz-input');
    const val = input?.value ?? '';
    if (!val.trim()) return;
    handleAnswer(checkRomajiAnswer(val, questions[index].target));
  });

  root.addEventListener('click', (e) => {
    const choiceBtn = e.target.closest('[data-choice]');
    if (choiceBtn && !answered) {
      const chosen = choiceBtn.dataset.choice;
      handleAnswer(chosen === questions[index].target.char, { chosenChar: chosen });
      return;
    }

    const speakBtn = e.target.closest('[data-speak-char]');
    if (speakBtn) {
      playKana({ char: speakBtn.dataset.speakChar, romaji: speakBtn.dataset.speakRomaji }, speakBtn);
      return;
    }

    const action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'back') onBack();
    else if (action === 'replay-audio' && questions[index]) {
      playKana(questions[index].target, $('#quiz-audio-btn'));
    } else if (action === 'next-question') advance();
    else if (action === 'finish-quiz') renderSummary();
    else if (action === 'retry-wrong') {
      const missedItems = summarizeQuiz(results).missed.map((m) => m.item);
      if (missedItems.length) startSession(missedItems, { retryWrong: true });
    } else if (action === 'restart-quiz') {
      startSession(pool, { retryWrong: false });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (!active || finished || e.altKey || e.ctrlKey || e.metaKey) return;
    const q = questions[index];
    if (!q) return;

    if (e.key === 'Enter' && answered) {
      e.preventDefault();
      advance();
      return;
    }

    if (!answered && q.direction !== 'kana-to-romaji') {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const choice = q.choices?.[idx];
        if (choice) {
          e.preventDefault();
          handleAnswer(choice.char === q.target.char, { chosenChar: choice.char });
        }
      } else if (e.key === ' ' && q.direction === 'audio-to-kana') {
        e.preventDefault();
        playKana(q.target, $('#quiz-audio-btn'));
      }
    }
  });

  // ---------- API ----------
  function start(prefs) {
    settings = { ...prefs };
    active = true;
    pool = getKanaPool(settings.script, settings.groups);
    if (!pool.length) {
      content.innerHTML = '<p class="py-16 text-center text-stone-500">Tidak ada huruf. Kembali dan pilih kelompok lain.</p>';
      return;
    }
    startSession(pool, { retryWrong: false });
  }

  function stop() {
    active = false;
    clearAutoTimer();
    audio.stop();
  }

  return { start, stop };
}
