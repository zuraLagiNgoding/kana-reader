// Statistik belajar per huruf (LocalStorage terpisah dari preferensi) + Export/Import JSON.

const KEY = 'kana-reader.stats.v1';
const EXPORT_FORMAT = 'kana-reader-progress';
const EXPORT_VERSION = 1;

function safeStorage() {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function sanitizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const correct = Number.isInteger(raw.correct) && raw.correct >= 0 ? raw.correct : 0;
  const wrong = Number.isInteger(raw.wrong) && raw.wrong >= 0 ? raw.wrong : 0;
  const lastTimeMs =
    typeof raw.lastTimeMs === 'number' && Number.isFinite(raw.lastTimeMs) && raw.lastTimeMs >= 0
      ? Math.round(raw.lastTimeMs)
      : null;
  const lastSeen = typeof raw.lastSeen === 'string' && raw.lastSeen.length > 0 ? raw.lastSeen : null;
  if (correct === 0 && wrong === 0 && lastTimeMs == null && lastSeen == null) return null;
  return { correct, wrong, lastTimeMs, lastSeen };
}

export function sanitizeStats(raw) {
  const items = {};
  const source = raw && typeof raw === 'object' && raw.items && typeof raw.items === 'object' ? raw.items : {};
  for (const [char, entry] of Object.entries(source)) {
    if (typeof char !== 'string' || !char.length || char.length > 8) continue;
    const clean = sanitizeItem(entry);
    if (clean) items[char] = clean;
  }
  return { version: 1, items };
}

export function loadStats() {
  const store = safeStorage();
  if (!store) return sanitizeStats(null);
  try {
    return sanitizeStats(JSON.parse(store.getItem(KEY)));
  } catch {
    return sanitizeStats(null);
  }
}

export function saveStats(stats) {
  const store = safeStorage();
  if (!store) return;
  try {
    store.setItem(KEY, JSON.stringify(sanitizeStats(stats)));
  } catch {
    // LocalStorage tidak tersedia / penuh: aplikasi tetap berjalan.
  }
}

/** Catat satu hasil jawaban untuk `char` (huruf kana). */
export function recordResult(char, { correct, timeMs = null, now = new Date().toISOString() } = {}) {
  const stats = loadStats();
  const prev = stats.items[char] ?? { correct: 0, wrong: 0, lastTimeMs: null, lastSeen: null };
  const next = {
    correct: prev.correct + (correct ? 1 : 0),
    wrong: prev.wrong + (correct ? 0 : 1),
    lastTimeMs: typeof timeMs === 'number' && Number.isFinite(timeMs) && timeMs >= 0 ? Math.round(timeMs) : prev.lastTimeMs,
    lastSeen: now,
  };
  stats.items[char] = next;
  saveStats(stats);
  return next;
}

export function getItemStat(char, stats = loadStats()) {
  return stats.items[char] ?? null;
}

/**
 * Status penguasaan untuk pewarnaan halus di Tabel:
 * - 'unseen': belum pernah dijawab
 * - 'weak': sering salah atau lambat
 * - 'learning': sudah pernah benar, belum cukup untuk kuat
 * - 'strong': akurasi tinggi dan cukup sering benar
 */
export function getItemLevel(stat) {
  if (!stat) return 'unseen';
  const total = stat.correct + stat.wrong;
  if (total === 0) return 'unseen';
  const accuracy = stat.correct / total;
  if (stat.wrong > 0 && (accuracy < 0.7 || (stat.correct < 2 && stat.wrong >= 1))) return 'weak';
  if (stat.correct >= 3 && accuracy >= 0.85 && (stat.lastTimeMs == null || stat.lastTimeMs < 3500)) return 'strong';
  if (stat.lastTimeMs != null && stat.lastTimeMs >= 4500 && stat.correct < 3) return 'weak';
  return 'learning';
}

/**
 * Bobot kemunculan untuk weighted random.
 * Huruf yang sering salah atau lambat dijawab punya bobot jauh lebih tinggi.
 */
export function getItemWeight(stat) {
  if (!stat) return 2.0;
  const total = stat.correct + stat.wrong;
  if (total === 0) return 2.0;

  const errorRate = stat.wrong / total;
  const errorBoost = errorRate * 6.0 + Math.min(stat.wrong, 5) * 0.6;
  const slowBoost =
    stat.lastTimeMs != null && stat.lastTimeMs > 1500
      ? Math.min((stat.lastTimeMs - 1500) / 1500, 2.5)
      : 0;

  if (stat.correct >= 3 && stat.wrong === 0 && (stat.lastTimeMs == null || stat.lastTimeMs < 2000)) {
    return 0.6;
  }
  return Math.max(0.5, 1.0 + errorBoost + slowBoost);
}

/** Buat objek JSON backup progress. */
export function buildProgressBackup(prefs = null) {
  return {
    format: EXPORT_FORMAT,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    stats: loadStats(),
    ...(prefs ? { prefs } : {}),
  };
}

/**
 * Validasi & muat backup progress JSON.
 * Mengembalikan `{ ok, stats, prefs?, itemCount, error? }`.
 */
export function parseProgressBackup(jsonText) {
  let parsed;
  try {
    parsed = typeof jsonText === 'string' ? JSON.parse(jsonText) : jsonText;
  } catch {
    return { ok: false, error: 'File bukan JSON yang valid.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Format backup tidak dikenali.' };
  }

  // Dukung format backup resmi maupun objek stats mentah ({ items: {...} }).
  const rawStats = parsed.stats ?? (parsed.items ? parsed : null);
  if (!rawStats || typeof rawStats !== 'object' || !rawStats.items || typeof rawStats.items !== 'object') {
    return { ok: false, error: 'Data statistik tidak ditemukan dalam file.' };
  }

  const stats = sanitizeStats(rawStats);
  return {
    ok: true,
    stats,
    prefs: parsed.prefs && typeof parsed.prefs === 'object' ? parsed.prefs : null,
    itemCount: Object.keys(stats.items).length,
  };
}

export function importProgressBackup(jsonText) {
  const result = parseProgressBackup(jsonText);
  if (!result.ok) return result;
  saveStats(result.stats);
  return result;
}

export function clearStats() {
  saveStats(sanitizeStats(null));
}
