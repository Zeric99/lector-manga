import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Settings,
  Maximize2,
  Minimize2,
  X,
  Loader2,
  AlertCircle,
  ScrollText,
  BookOpen,
} from 'lucide-react';
import { loadArchiveUrlPages } from '../utils/archiveLoader';
import { saveReadingProgress } from '../utils/storage';

const BG_CLASSES = {
  oled: 'bg-black',
  dark: 'bg-[#121218]',
  sepia: 'bg-[#1f1b16]',
};

export default function ReaderView({
  manga,
  chapterIndex,
  initialPage = 0,
  settings,
  onUpdateSettings,
  onChangeChapter,
  onExit,
  onProgressSaved,
}) {
  const chapter = manga.chapters[chapterIndex];
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(initialPage);
  const [showHud, setShowHud] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const pageRefs = useRef([]);
  const createdBlobUrlsRef = useRef([]);

  const hasPrevChapter = chapterIndex > 0;
  const hasNextChapter = chapterIndex < manga.chapters.length - 1;

  // Load chapter pages (either direct image URLs or remote .cbz/.zip)
  useEffect(() => {
    let cancelled = false;

    const cleanupBlobs = () => {
      createdBlobUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      createdBlobUrlsRef.current = [];
    };

    async function loadChapter() {
      cleanupBlobs();
      setLoading(true);
      setError(null);
      setPages([]);

      try {
        if (chapter.type === 'archive' && chapter.archiveUrl) {
          const extracted = await loadArchiveUrlPages(chapter.archiveUrl);
          if (cancelled) {
            extracted.forEach((url) => URL.revokeObjectURL(url));
            return;
          }
          createdBlobUrlsRef.current = extracted;
          setPages(extracted);
          setCurrentPage(Math.min(initialPage, Math.max(0, extracted.length - 1)));
        } else {
          const list = chapter.pages || [];
          setPages(list);
          setCurrentPage(Math.min(initialPage, Math.max(0, list.length - 1)));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Error cargando las páginas del capítulo.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadChapter();

    return () => {
      cancelled = true;
      cleanupBlobs();
    };
  }, [chapter, initialPage]);

  // Save reading progress whenever page or chapter changes
  useEffect(() => {
    if (!loading && pages.length > 0) {
      saveReadingProgress(manga.id, chapter.id, currentPage, pages.length);
      onProgressSaved?.();
    }
  }, [manga.id, chapter.id, currentPage, pages.length, loading, onProgressSaved]);

  // Prefetch next 3 pages in paged modes
  useEffect(() => {
    if (settings.mode === 'cascade' || pages.length === 0) return;
    for (let offset = 1; offset <= 3; offset++) {
      const nextIdx = currentPage + offset;
      if (nextIdx < pages.length) {
        const img = new Image();
        img.src = pages[nextIdx];
      }
    }
  }, [currentPage, pages, settings.mode]);

  // Scroll to initialPage in cascade mode once loaded
  useEffect(() => {
    if (settings.mode === 'cascade' && !loading && pages.length > 0 && initialPage > 0) {
      const target = pageRefs.current[initialPage];
      if (target) {
        setTimeout(() => target.scrollIntoView({ behavior: 'auto', block: 'start' }), 60);
      }
    } else if (settings.mode === 'cascade' && !loading && initialPage === 0) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [loading, pages.length, settings.mode, initialPage, chapterIndex]);

  // Track visible page in cascade mode using IntersectionObserver
  useEffect(() => {
    if (settings.mode !== 'cascade' || loading || pages.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry = null;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            if (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio) {
              bestEntry = entry;
            }
          }
        }
        if (bestEntry) {
          const idx = Number(bestEntry.target.dataset.pageIndex);
          if (!Number.isNaN(idx)) {
            setCurrentPage(idx);
          }
        }
      },
      {
        rootMargin: '-25% 0px -25% 0px',
        threshold: [0.1, 0.4, 0.7],
      }
    );

    pageRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [settings.mode, loading, pages]);

  const goToPage = useCallback(
    (targetIdx) => {
      const clamped = Math.max(0, Math.min(pages.length - 1, targetIdx));
      setCurrentPage(clamped);
      if (settings.mode === 'cascade') {
        const el = pageRefs.current[clamped];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [pages.length, settings.mode]
  );

  const goNextPage = useCallback(() => {
    if (currentPage < pages.length - 1) {
      goToPage(currentPage + 1);
    } else if (hasNextChapter) {
      onChangeChapter(chapterIndex + 1, 0);
    }
  }, [currentPage, pages.length, hasNextChapter, onChangeChapter, chapterIndex, goToPage]);

  const goPrevPage = useCallback(() => {
    if (currentPage > 0) {
      goToPage(currentPage - 1);
    } else if (hasPrevChapter) {
      onChangeChapter(chapterIndex - 1, 0);
    }
  }, [currentPage, hasPrevChapter, onChangeChapter, chapterIndex, goToPage]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT') return;

      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key === 'Escape') {
        if (showSettings) {
          setShowSettings(false);
        } else if (!document.fullscreenElement) {
          onExit();
        }
      } else if (settings.mode !== 'cascade') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          settings.mode === 'rtl' ? goPrevPage() : goNextPage();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          settings.mode === 'rtl' ? goNextPage() : goPrevPage();
        } else if (e.key === ' ') {
          e.preventDefault();
          goNextPage();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settings.mode, goNextPage, goPrevPage, toggleFullscreen, showSettings, onExit]);

  // Tap zone handler for paged modes
  const handlePagedClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;

    if (relX < 0.3) {
      settings.mode === 'rtl' ? goNextPage() : goPrevPage();
    } else if (relX > 0.7) {
      settings.mode === 'rtl' ? goPrevPage() : goNextPage();
    } else {
      setShowHud((v) => !v);
    }
  };

  // Compute image style based on settings
  const getImageStyle = () => {
    if (settings.mode === 'cascade') {
      const maxWidthPx = Math.round((860 * settings.zoom) / 100);
      return {
        width: '100%',
        maxWidth: `${maxWidthPx}px`,
      };
    }

    if (settings.fit === 'screen') {
      return {
        maxHeight: '100vh',
        maxWidth: '100vw',
        width: 'auto',
        height: 'auto',
        objectFit: 'contain',
      };
    }

    if (settings.fit === 'original') {
      return {
        width: 'auto',
        maxWidth: 'none',
      };
    }

    // fit === 'width'
    const maxWidthPx = Math.round((960 * settings.zoom) / 100);
    return {
      width: '100%',
      maxWidth: `${maxWidthPx}px`,
      height: 'auto',
    };
  };

  const bgClass = BG_CLASSES[settings.bg] || BG_CLASSES.oled;

  return (
    <div className={`min-h-screen ${bgClass} text-zinc-100 select-none relative`}>
      {/* Top Floating Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-transform duration-200 ${
          showHud ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="bg-obsidian-950/90 backdrop-blur-xl border-b border-white/10 px-3 sm:px-5 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={onExit}
              className="p-2 rounded-xl hover:bg-white/10 text-zinc-200 transition shrink-0"
              title="Salir del lector"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-bold text-white truncate">
                {manga.title}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {chapter.title}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {manga.chapters.length > 1 && (
              <select
                value={chapterIndex}
                onChange={(e) => onChangeChapter(Number(e.target.value), 0)}
                className="hidden md:block max-w-[200px] px-2.5 py-1.5 rounded-lg bg-obsidian-800 border border-white/10 text-xs font-medium text-zinc-100 focus:outline-none focus:border-rose-500"
              >
                {manga.chapters.map((ch, idx) => (
                  <option key={ch.id} value={idx}>
                    {ch.title}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowSettings(true)}
              className="p-2 rounded-xl hover:bg-white/10 text-zinc-200 transition"
              title="Ajustes del lector"
            >
              <Settings className="w-5 h-5" />
            </button>

            <button
              onClick={toggleFullscreen}
              className="p-2 rounded-xl hover:bg-white/10 text-zinc-200 transition"
              title="Pantalla completa (F)"
            >
              {isFullscreen ? (
                <Minimize2 className="w-5 h-5" />
              ) : (
                <Maximize2 className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      {loading ? (
        <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6">
          <Loader2 className="w-10 h-10 text-rose-500 animate-spin" />
          <p className="text-sm font-medium text-zinc-400">
            Cargando páginas del capítulo...
          </p>
        </div>
      ) : error ? (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
          <AlertCircle className="w-12 h-12 text-rose-500" />
          <h3 className="text-lg font-bold text-white">Error al cargar</h3>
          <p className="text-sm text-zinc-400 max-w-md">{error}</p>
          <button
            onClick={onExit}
            className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white transition"
          >
            Volver
          </button>
        </div>
      ) : settings.mode === 'cascade' ? (
        /* CASCADE / WEBTOON MODE */
        <div
          className={`flex flex-col items-center pt-14 pb-28 ${
            settings.gap ? 'gap-2 sm:gap-3' : 'gap-0'
          }`}
          onClick={() => setShowHud((v) => !v)}
        >
          {pages.map((src, idx) => (
            <div
              key={`${chapter.id}-${idx}`}
              ref={(el) => {
                pageRefs.current[idx] = el;
              }}
              data-page-index={idx}
              className="w-full flex justify-center"
            >
              <img
                src={src}
                alt={`Página ${idx + 1}`}
                loading={idx < 3 ? 'eager' : 'lazy'}
                decoding="async"
                style={getImageStyle()}
                className="block shadow-2xl"
              />
            </div>
          ))}

          {/* End of chapter navigation card */}
          <div
            className="w-full max-w-xl mx-auto px-4 mt-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="rounded-2xl bg-obsidian-900 border border-white/10 p-6 text-center space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-rose-400">
                Fin de {chapter.title}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {hasPrevChapter && (
                  <button
                    onClick={() => onChangeChapter(chapterIndex - 1, 0)}
                    className="px-4 py-2.5 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 border border-white/10 text-sm font-semibold text-zinc-200 transition"
                  >
                    ← Capítulo anterior
                  </button>
                )}
                {hasNextChapter ? (
                  <button
                    onClick={() => onChangeChapter(chapterIndex + 1, 0)}
                    className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition"
                  >
                    Siguiente capítulo →
                  </button>
                ) : (
                  <button
                    onClick={onExit}
                    className="px-5 py-2.5 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-sm font-bold text-white transition"
                  >
                    Volver a la ficha del manga
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* PAGED MODE (RTL Manga / LTR Comic) */
        <div
          className="min-h-screen w-full flex items-center justify-center cursor-pointer overflow-auto"
          onClick={handlePagedClick}
        >
          {pages[currentPage] && (
            <img
              src={pages[currentPage]}
              alt={`Página ${currentPage + 1}`}
              style={getImageStyle()}
              className="block mx-auto shadow-2xl"
            />
          )}
        </div>
      )}

      {/* Subtle floating page badge when HUD is hidden */}
      {!showHud && !loading && pages.length > 0 && (
        <div className="fixed bottom-3 right-3 z-30 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-bold text-zinc-300 pointer-events-none">
          {currentPage + 1} / {pages.length}
        </div>
      )}

      {/* Bottom Floating Bar */}
      <footer
        className={`fixed bottom-0 inset-x-0 z-40 transition-transform duration-200 ${
          showHud ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="bg-obsidian-950/90 backdrop-blur-xl border-t border-white/10 px-3 sm:px-6 py-3">
          <div className="max-w-4xl mx-auto flex items-center gap-3 sm:gap-4">
            <button
              onClick={() =>
                hasPrevChapter && onChangeChapter(chapterIndex - 1, 0)
              }
              disabled={!hasPrevChapter}
              className="p-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 disabled:opacity-30 text-zinc-200 transition shrink-0"
              title="Capítulo anterior"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex-1 flex items-center gap-3">
              <span className="text-xs font-bold text-zinc-300 tabular-nums w-12 text-right shrink-0">
                {pages.length > 0 ? `${currentPage + 1}/${pages.length}` : '0/0'}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(0, pages.length - 1)}
                value={currentPage}
                onChange={(e) => goToPage(Number(e.target.value))}
                disabled={pages.length <= 1}
                className="reader-range flex-1"
              />
            </div>

            <button
              onClick={() =>
                hasNextChapter && onChangeChapter(chapterIndex + 1, 0)
              }
              disabled={!hasNextChapter}
              className="p-2 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 disabled:opacity-30 text-zinc-200 transition shrink-0"
              title="Siguiente capítulo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </footer>

      {/* Settings Drawer */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex justify-end"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full max-w-sm bg-obsidian-900 border-l border-white/10 h-full overflow-y-auto p-6 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Ajustes de lectura
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reading Mode */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Modo de lectura
              </label>
              <div className="grid grid-cols-1 gap-2">
                {[
                  {
                    id: 'cascade',
                    label: 'Cascada / Webtoon',
                    desc: 'Scroll vertical continuo (ideal móvil)',
                    icon: ScrollText,
                  },
                  {
                    id: 'rtl',
                    label: 'Manga (Derecha → Izquierda)',
                    desc: 'Paginado tradicional japonés',
                    icon: BookOpen,
                  },
                  {
                    id: 'ltr',
                    label: 'Cómic (Izquierda → Derecha)',
                    desc: 'Paginado occidental',
                    icon: BookOpen,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = settings.mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onUpdateSettings({ mode: opt.id })}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition ${
                        active
                          ? 'bg-rose-500/15 border-rose-500 text-white'
                          : 'bg-obsidian-800/70 border-white/5 text-zinc-300 hover:border-white/15'
                      }`}
                    >
                      <Icon
                        className={`w-5 h-5 shrink-0 ${
                          active ? 'text-rose-400' : 'text-zinc-500'
                        }`}
                      />
                      <div>
                        <p className="text-sm font-semibold">{opt.label}</p>
                        <p className="text-[11px] text-zinc-400">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Image Fit (only for paged modes) */}
            {settings.mode !== 'cascade' && (
              <div className="space-y-2.5">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Ajuste de imagen
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'screen', label: 'Pantalla' },
                    { id: 'width', label: 'Ancho' },
                    { id: 'original', label: 'Original' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => onUpdateSettings({ fit: opt.id })}
                      className={`py-2 px-2 rounded-xl border text-xs font-semibold transition ${
                        settings.fit === opt.id
                          ? 'bg-rose-500/15 border-rose-500 text-white'
                          : 'bg-obsidian-800/70 border-white/5 text-zinc-300 hover:border-white/15'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Zoom */}
            {(settings.mode === 'cascade' || settings.fit === 'width') && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                    Tamaño / Zoom
                  </label>
                  <span className="text-xs font-bold text-rose-400">
                    {settings.zoom}%
                  </span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  step={5}
                  value={settings.zoom}
                  onChange={(e) =>
                    onUpdateSettings({ zoom: Number(e.target.value) })
                  }
                  className="reader-range w-full"
                />
              </div>
            )}

            {/* Cascade gap toggle */}
            {settings.mode === 'cascade' && (
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="text-sm font-semibold text-zinc-200">
                    Separación entre páginas
                  </p>
                  <p className="text-xs text-zinc-400">
                    Desactívalo para webtoons continuos
                  </p>
                </div>
                <button
                  onClick={() => onUpdateSettings({ gap: !settings.gap })}
                  className={`w-11 h-6 rounded-full transition relative ${
                    settings.gap ? 'bg-rose-600' : 'bg-obsidian-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${
                      settings.gap ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Background color */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                Fondo del visor
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'oled', label: 'Negro OLED', swatch: 'bg-black' },
                  { id: 'dark', label: 'Gris oscuro', swatch: 'bg-[#121218]' },
                  { id: 'sepia', label: 'Sepia', swatch: 'bg-[#1f1b16]' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => onUpdateSettings({ bg: opt.id })}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border text-xs font-semibold transition ${
                      settings.bg === opt.id
                        ? 'bg-rose-500/15 border-rose-500 text-white'
                        : 'bg-obsidian-800/70 border-white/5 text-zinc-300 hover:border-white/15'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border border-white/20 ${opt.swatch}`}
                    />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mobile Chapter Selector inside settings */}
            {manga.chapters.length > 1 && (
              <div className="space-y-2 md:hidden">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                  Cambiar capítulo
                </label>
                <select
                  value={chapterIndex}
                  onChange={(e) => {
                    onChangeChapter(Number(e.target.value), 0);
                    setShowSettings(false);
                  }}
                  className="w-full px-3 py-2.5 rounded-xl bg-obsidian-800 border border-white/10 text-sm text-zinc-100"
                >
                  {manga.chapters.map((ch, idx) => (
                    <option key={ch.id} value={idx}>
                      {ch.title}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
