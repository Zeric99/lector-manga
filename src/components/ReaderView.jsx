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
  Sun,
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
  const lastScrollYRef = useRef(0);
  const touchStartRef = useRef(null);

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

  // Auto-hide HUD on scroll down in cascade mode (mobile reading ergonomics)
  useEffect(() => {
    if (settings.mode !== 'cascade') return;

    const handleScroll = () => {
      const y = window.scrollY;
      if (y > 60 && y - lastScrollYRef.current > 24) {
        setShowHud(false);
      }
      lastScrollYRef.current = y;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [settings.mode]);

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

  // Touch swipe handlers for mobile paged reading (ignores pinch-to-zoom)
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY, time: Date.now() };
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    const dt = Date.now() - touchStartRef.current.time;
    touchStartRef.current = null;

    // Horizontal swipe threshold: > 48px, mostly horizontal, < 500ms
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && dt < 500) {
      if (dx > 0) {
        // Swiped right
        settings.mode === 'rtl' ? goNextPage() : goPrevPage();
      } else {
        // Swiped left
        settings.mode === 'rtl' ? goPrevPage() : goNextPage();
      }
    }
  };

  // Tap zone handler for paged modes
  const handlePagedClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;

    if (relX < 0.28) {
      settings.mode === 'rtl' ? goNextPage() : goPrevPage();
    } else if (relX > 0.72) {
      settings.mode === 'rtl' ? goPrevPage() : goNextPage();
    } else {
      setShowHud((v) => !v);
    }
  };

  // Compute image style based on settings (including night brightness dimmer)
  const getImageStyle = () => {
    const brightnessFilter =
      settings.brightness && settings.brightness < 100
        ? `brightness(${settings.brightness}%)`
        : undefined;

    if (settings.mode === 'cascade') {
      const maxWidthPx = Math.round((860 * settings.zoom) / 100);
      return {
        width: '100%',
        maxWidth: `${maxWidthPx}px`,
        filter: brightnessFilter,
      };
    }

    if (settings.fit === 'screen') {
      return {
        maxHeight: '100dvh',
        maxWidth: '100vw',
        width: 'auto',
        height: 'auto',
        objectFit: 'contain',
        filter: brightnessFilter,
      };
    }

    if (settings.fit === 'original') {
      return {
        width: 'auto',
        maxWidth: 'none',
        filter: brightnessFilter,
      };
    }

    // fit === 'width'
    const maxWidthPx = Math.round((960 * settings.zoom) / 100);
    return {
      width: '100%',
      maxWidth: `${maxWidthPx}px`,
      height: 'auto',
      filter: brightnessFilter,
    };
  };

  const progressPercent =
    pages.length > 0 ? Math.round(((currentPage + 1) / pages.length) * 100) : 0;

  const bgClass = BG_CLASSES[settings.bg] || BG_CLASSES.oled;

  return (
    <div className={`min-h-[100dvh] ${bgClass} text-zinc-100 select-none relative`}>
      {/* Top Floating Bar */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-transform duration-200 ${
          showHud ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="bg-obsidian-950/92 backdrop-blur-xl border-b border-white/10 safe-pt">
          <div className="px-2.5 sm:px-5 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
              <button
                onClick={onExit}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 active:bg-white/15 text-zinc-200 transition shrink-0"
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

            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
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
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 active:bg-white/15 text-zinc-200 transition"
                title="Ajustes del lector"
              >
                <Settings className="w-5 h-5" />
              </button>

              <button
                onClick={toggleFullscreen}
                className="hidden sm:flex min-w-[44px] min-h-[44px] items-center justify-center rounded-xl hover:bg-white/10 active:bg-white/15 text-zinc-200 transition"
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
        </div>
      </header>

      {/* Main Content Area */}
      {loading ? (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-3 p-6">
          <Loader2 className="w-10 h-10 text-rose-500 animate-spin" />
          <p className="text-sm font-medium text-zinc-400">
            Cargando páginas del capítulo...
          </p>
        </div>
      ) : error ? (
        <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 p-6 text-center">
          <AlertCircle className="w-12 h-12 text-rose-500" />
          <h3 className="text-lg font-bold text-white">Error al cargar</h3>
          <p className="text-sm text-zinc-400 max-w-md">{error}</p>
          <button
            onClick={onExit}
            className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white transition"
          >
            Volver
          </button>
        </div>
      ) : settings.mode === 'cascade' ? (
        /* CASCADE / WEBTOON MODE (Edge-to-edge on mobile) */
        <div
          className={`flex flex-col items-center pb-28 ${
            settings.gap ? 'gap-1.5 sm:gap-3' : 'gap-0'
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
                className="block"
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
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                {hasPrevChapter && (
                  <button
                    onClick={() => onChangeChapter(chapterIndex - 1, 0)}
                    className="px-4 py-3 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 border border-white/10 text-sm font-semibold text-zinc-200 transition active:scale-95"
                  >
                    ← Capítulo anterior
                  </button>
                )}
                {hasNextChapter ? (
                  <button
                    onClick={() => onChangeChapter(chapterIndex + 1, 0)}
                    className="px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-sm font-bold text-white shadow-lg shadow-rose-600/25 transition active:scale-95"
                  >
                    Siguiente capítulo →
                  </button>
                ) : (
                  <button
                    onClick={onExit}
                    className="px-5 py-3 rounded-xl bg-obsidian-800 hover:bg-obsidian-700 text-sm font-bold text-white transition active:scale-95"
                  >
                    Volver a la ficha del manga
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* PAGED MODE (RTL Manga / LTR Comic) with Swipe + Tap Zones */
        <div
          className="min-h-[100dvh] w-full flex items-center justify-center cursor-pointer overflow-auto"
          onClick={handlePagedClick}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {pages[currentPage] && (
            <img
              src={pages[currentPage]}
              alt={`Página ${currentPage + 1}`}
              style={getImageStyle()}
              className="block mx-auto"
            />
          )}
        </div>
      )}

      {/* Subtle floating page badge & progress bar when HUD is hidden */}
      {!showHud && !loading && pages.length > 0 && (
        <>
          <div
            className="fixed bottom-3 right-3 z-30 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-bold text-zinc-300 pointer-events-none"
            style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
          >
            {currentPage + 1} / {pages.length}
          </div>
          <div className="fixed bottom-0 inset-x-0 z-30 h-[2px] bg-white/10 pointer-events-none">
            <div
              className="h-full bg-rose-500 transition-all duration-200"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </>
      )}

      {/* Bottom Floating Bar */}
      <footer
        className={`fixed bottom-0 inset-x-0 z-40 transition-transform duration-200 ${
          showHud ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="bg-obsidian-950/92 backdrop-blur-xl border-t border-white/10 px-3 sm:px-6 pt-2.5 pb-3 safe-pb">
          <div className="max-w-4xl mx-auto flex items-center gap-2.5 sm:gap-4">
            <button
              onClick={() =>
                hasPrevChapter && onChangeChapter(chapterIndex - 1, 0)
              }
              disabled={!hasPrevChapter}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-obsidian-800 hover:bg-obsidian-700 active:scale-95 disabled:opacity-30 text-zinc-200 transition shrink-0"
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
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-obsidian-800 hover:bg-obsidian-700 active:scale-95 disabled:opacity-30 text-zinc-200 transition shrink-0"
              title="Siguiente capítulo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Sheet / Desktop Right Drawer for Settings */}
      {showSettings && (
        <div
          className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-stretch sm:justify-end"
          onClick={() => setShowSettings(false)}
        >
          <div
            className="w-full sm:max-w-sm bg-obsidian-900 border-t sm:border-t-0 sm:border-l border-white/10 rounded-t-3xl sm:rounded-none max-h-[85dvh] sm:max-h-full sm:h-full overflow-y-auto px-5 pt-3 pb-8 sm:p-6 safe-pb space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag handle indicator */}
            <div className="w-10 h-1.5 rounded-full bg-zinc-700 mx-auto sm:hidden" />

            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">
                Ajustes de lectura
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl hover:bg-white/10 text-zinc-400 hover:text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Reading Mode */}
            <div className="space-y-2">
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
                    desc: 'Desliza o toca los bordes',
                    icon: BookOpen,
                  },
                  {
                    id: 'ltr',
                    label: 'Cómic (Izquierda → Derecha)',
                    desc: 'Paginado occidental con gestos',
                    icon: BookOpen,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = settings.mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() => onUpdateSettings({ mode: opt.id })}
                      className={`flex items-center gap-3 p-3.5 min-h-[54px] rounded-xl border text-left transition active:scale-[0.99] ${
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
              <div className="space-y-2">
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
                      className={`py-2.5 px-2 min-h-[44px] rounded-xl border text-xs font-semibold transition ${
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
              <div className="space-y-1.5">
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
              <div className="flex items-center justify-between py-1">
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
                  className={`w-12 h-7 rounded-full transition relative shrink-0 ${
                    settings.gap ? 'bg-rose-600' : 'bg-obsidian-700'
                  }`}
                >
                  <span
                    className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-all ${
                      settings.gap ? 'left-6' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Night reading brightness dimmer */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-rose-400" />
                  Brillo (lectura nocturna)
                </label>
                <span className="text-xs font-bold text-rose-400">
                  {settings.brightness ?? 100}%
                </span>
              </div>
              <input
                type="range"
                min={35}
                max={100}
                step={5}
                value={settings.brightness ?? 100}
                onChange={(e) =>
                  onUpdateSettings({ brightness: Number(e.target.value) })
                }
                className="reader-range w-full"
              />
            </div>

            {/* Background color */}
            <div className="space-y-2">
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
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-xs font-semibold transition ${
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
                  className="w-full px-3 py-3 rounded-xl bg-obsidian-800 border border-white/10 text-sm text-zinc-100"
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
