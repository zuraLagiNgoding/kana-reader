// Titik masuk aplikasi: state, navigasi antar halaman, dan wiring modul.

import { loadPrefs, savePrefs } from './storage.js';
import { createSetupView } from './views/setup.js';
import { createPracticeView } from './views/practice.js';
import { createQuizView } from './views/quiz.js';
import { createChartView } from './views/chart.js';

const PRACTICE_HASH = '#latihan';
const QUIZ_HASH = '#quiz';
const CHART_HASH = '#tabel';

const setupRoot = document.getElementById('view-setup');
const practiceRoot = document.getElementById('view-practice');
const quizRoot = document.getElementById('view-quiz');
const chartRoot = document.getElementById('view-chart');

let state = loadPrefs();

function setState(patch) {
  state = { ...state, ...patch };
  savePrefs(state);
  setup.update(state);
}

/** Kembali lewat riwayat agar tombol Back browser/HP konsisten. */
function goBack() {
  if (history.state?.view) history.back();
  else showSetup();
}

function openPractice() {
  history.pushState({ view: 'practice' }, '', PRACTICE_HASH);
  showPractice();
}

function openQuiz() {
  history.pushState({ view: 'quiz' }, '', QUIZ_HASH);
  showQuiz();
}

const setup = createSetupView({
  root: setupRoot,
  onChange: setState,
  onStart: () => (state.practice === 'quiz' ? openQuiz() : openPractice()),
  onImport: (importedPrefs) => {
    if (importedPrefs) setState(importedPrefs);
    else setup.update(state);
  },
});

setupRoot.querySelector('[data-action="open-chart"]').addEventListener('click', () => {
  history.pushState({ view: 'chart' }, '', CHART_HASH);
  showChart();
});

const practice = createPracticeView({ root: practiceRoot, onBack: goBack, onPrefChange: setState });
const quiz = createQuizView({ root: quizRoot, onBack: goBack });

const chart = createChartView({
  root: chartRoot,
  onBack: goBack,
  onPractice: (patch) => {
    setState(patch);
    openPractice();
  },
  onQuiz: (patch) => {
    setState(patch);
    openQuiz();
  },
});

function showOnly(root) {
  for (const r of [setupRoot, practiceRoot, quizRoot, chartRoot]) r.hidden = r !== root;
  window.scrollTo(0, 0);
}

function showPractice() {
  if (!state.groups.length) return showSetup();
  quiz.stop();
  chart.stop();
  showOnly(practiceRoot);
  practice.start(state);
}

function showQuiz() {
  if (!state.groups.length) return showSetup();
  practice.stop();
  chart.stop();
  showOnly(quizRoot);
  quiz.start(state);
}

function showChart() {
  practice.stop();
  quiz.stop();
  showOnly(chartRoot);
  chart.start(state);
}

function showSetup() {
  practice.stop();
  quiz.stop();
  chart.stop();
  showOnly(setupRoot);
  setup.update(state);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
}

window.addEventListener('popstate', () => {
  if (location.hash === PRACTICE_HASH && state.groups.length) showPractice();
  else if (location.hash === QUIZ_HASH && state.groups.length) showQuiz();
  else if (location.hash === CHART_HASH) showChart();
  else showSetup();
});

// ---------- Init ----------
setup.update(state);
// Dibuka langsung di #tabel / #quiz / #latihan: tanpa history.state, tombol Kembali menuju pengaturan.
if (location.hash === CHART_HASH) showChart();
else if (location.hash === QUIZ_HASH && state.groups.length) showQuiz();
else if (location.hash === PRACTICE_HASH && state.groups.length) showPractice();
else showSetup();
