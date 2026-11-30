const PROGRESS_KEY = 'komareader_progress_v1';
const SETTINGS_KEY = 'komareader_settings_v1';

export const DEFAULT_SETTINGS = {
  mode: 'cascade', // 'cascade' | 'rtl' | 'ltr'
  fit: 'width', // 'width' | 'screen' | 'original'
  zoom: 100, // 50 - 150 (applied in cascade or width mode)
  bg: 'oled', // 'oled' | 'dark' | 'sepia'
  gap: true, // gap between pages in cascade mode
};

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadAllProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveReadingProgress(mangaId, chapterId, pageIndex, totalPages) {
  if (!mangaId || mangaId.startsWith('local-')) return;
  try {
    const all = loadAllProgress();
    const prev = all[mangaId] || { readChapters: [] };
    const readSet = new Set(prev.readChapters || []);
    if (totalPages > 0 && pageIndex >= totalPages - 1) {
      readSet.add(chapterId);
    }

    all[mangaId] = {
      chapterId,
      pageIndex,
      totalPages,
      updatedAt: Date.now(),
      readChapters: Array.from(readSet),
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

export function getLastReadManga(progressMap) {
  const entries = Object.entries(progressMap || {});
  if (entries.length === 0) return null;
  entries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  return { mangaId: entries[0][0], ...entries[0][1] };
}
