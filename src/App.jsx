import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import LibraryView from './components/LibraryView';
import MangaDetailView from './components/MangaDetailView';
import ReaderView from './components/ReaderView';
import {
  loadAllProgress,
  loadFavorites,
  loadSettings,
  saveSettings,
  toggleChapterReadStatus,
  toggleFavoriteManga,
} from './utils/storage';
import { loadLocalFilesAsManga } from './utils/archiveLoader';
import { updateSequentialChapters } from './utils/chapterFeed';

export default function App() {
  const [mangas, setMangas] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [progressMap, setProgressMap] = useState(() => loadAllProgress());
  const [favorites, setFavorites] = useState(() => loadFavorites());
  const [settings, setSettings] = useState(() => loadSettings());

  // Navigation state: 'library' | 'detail' | 'reader'
  const [view, setView] = useState('library');
  const [activeManga, setActiveManga] = useState(null);
  const [activeChapterIndex, setActiveChapterIndex] = useState(0);
  const [initialPage, setInitialPage] = useState(0);

  // Local file reading state
  const [loadingLocal, setLoadingLocal] = useState(false);
  const [localError, setLocalError] = useState(null);

  useEffect(() => {
    async function fetchCatalog() {
      try {
        const res = await fetch('./mangas/catalog.json', { cache: 'no-cache' });
        if (res.ok) {
          const data = await res.json();
          const entries = Array.isArray(data.mangas) ? data.mangas : [];
          setMangas(await Promise.all(entries.map(updateSequentialChapters)));
        }
      } catch (err) {
        console.error('Error cargando catalog.json:', err);
      } finally {
        setLoadingCatalog(false);
      }
    }
    fetchCatalog();
  }, []);

  const refreshProgress = useCallback(() => {
    setProgressMap(loadAllProgress());
  }, []);

  const handleToggleFavorite = useCallback((mangaId) => {
    setFavorites(toggleFavoriteManga(mangaId));
  }, []);

  const handleToggleChapterRead = useCallback((mangaId, chapterId) => {
    setProgressMap(toggleChapterReadStatus(mangaId, chapterId));
  }, []);

  const handleUpdateSettings = useCallback((partial) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  }, []);

  const cleanupLocalManga = useCallback((mangaObj) => {
    if (mangaObj?.id?.startsWith('local-')) {
      mangaObj.chapters?.forEach((ch) => {
        if (ch.isBlobUrls) {
          ch.pages?.forEach((url) => URL.revokeObjectURL(url));
        }
      });
    }
  }, []);

  const handleSelectManga = (manga) => {
    setActiveManga(manga);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleReadChapter = (manga, chapterIdx, startPage = 0) => {
    setActiveManga(manga);
    setActiveChapterIndex(chapterIdx);
    setInitialPage(startPage);
    setView('reader');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenLocalFiles = async (fileList) => {
    setLoadingLocal(true);
    setLocalError(null);
    try {
      const result = await loadLocalFilesAsManga(fileList);
      if (result) {
        cleanupLocalManga(activeManga);
        setActiveManga(result.manga);
        setActiveChapterIndex(result.chapterIndex);
        setInitialPage(0);
        setView('reader');
      }
    } catch (err) {
      setLocalError(err.message || 'No se pudieron abrir los archivos locales.');
    } finally {
      setLoadingLocal(false);
    }
  };

  const handleExitReader = () => {
    if (activeManga?.id?.startsWith('local-')) {
      cleanupLocalManga(activeManga);
      setActiveManga(null);
      setView('library');
    } else {
      setView('detail');
    }
    refreshProgress();
  };

  if (loadingCatalog) {
    return (
      <div className="min-h-screen bg-obsidian-950 flex flex-col items-center justify-center gap-3 text-zinc-400">
        <Loader2 className="w-9 h-9 text-rose-500 animate-spin" />
        <p className="text-sm font-medium">Cargando biblioteca...</p>
      </div>
    );
  }

  if (view === 'reader' && activeManga) {
    return (
      <ReaderView
        manga={activeManga}
        chapterIndex={activeChapterIndex}
        initialPage={initialPage}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onChangeChapter={(newIdx, startPage = 0) => {
          setActiveChapterIndex(newIdx);
          setInitialPage(startPage);
        }}
        onExit={handleExitReader}
        onProgressSaved={refreshProgress}
      />
    );
  }

  if (view === 'detail' && activeManga) {
    return (
      <MangaDetailView
        manga={activeManga}
        progress={progressMap[activeManga.id]}
        isFavorite={favorites.includes(activeManga.id)}
        onToggleFavorite={handleToggleFavorite}
        onToggleChapterRead={handleToggleChapterRead}
        onBack={() => setView('library')}
        onReadChapter={(chapterIdx, startPage) =>
          handleReadChapter(activeManga, chapterIdx, startPage)
        }
      />
    );
  }

  return (
    <LibraryView
      mangas={mangas}
      progressMap={progressMap}
      favorites={favorites}
      onToggleFavorite={handleToggleFavorite}
      onSelectManga={handleSelectManga}
      onContinueReading={handleReadChapter}
      onOpenLocalFiles={handleOpenLocalFiles}
      loadingLocal={loadingLocal}
      localError={localError}
      onClearLocalError={() => setLocalError(null)}
    />
  );
}
