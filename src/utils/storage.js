const PROGRESS_KEY = 'komareader_progress_v1';
const SETTINGS_KEY = 'komareader_settings_v1';
const FAVORITES_KEY = 'pushitomanga_favorites_v1';

export const DEFAULT_SETTINGS = {
  mode: 'cascade', // 'cascade' | 'rtl' | 'ltr'
  fit: 'width', // 'width' | 'screen' | 'original'
  zoom: 100, // 50 - 150
  bg: 'oled', // 'oled' | 'dark' | 'sepia'
  gap: true, // gap between pages in cascade mode
  brightness: 100, // 35 - 100 (night reading dimmer)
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

export function loadFavorites() {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteManga(mangaId) {
  const current = new Set(loadFavorites());
  if (current.has(mangaId)) {
    current.delete(mangaId);
  } else {
    current.add(mangaId);
  }
  const next = Array.from(current);
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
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

export function toggleChapterReadStatus(mangaId, chapterId) {
  if (!mangaId || mangaId.startsWith('local-')) return loadAllProgress();
  try {
    const all = loadAllProgress();
    const prev = all[mangaId] || { readChapters: [] };
    const readSet = new Set(prev.readChapters || []);
    if (readSet.has(chapterId)) {
      readSet.delete(chapterId);
    } else {
      readSet.add(chapterId);
    }
    all[mangaId] = {
      ...prev,
      readChapters: Array.from(readSet),
    };
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
    return all;
  } catch {
    return loadAllProgress();
  }
}

export function getLastReadManga(progressMap) {
  const entries = Object.entries(progressMap || {}).filter(
    ([, data]) => data && data.chapterId
  );
  if (entries.length === 0) return null;
  entries.sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));
  return { mangaId: entries[0][0], ...entries[0][1] };
}
