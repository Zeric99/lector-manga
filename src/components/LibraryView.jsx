import React, { useRef, useState } from 'react';
import {
  BookOpen,
  Search,
  Upload,
  Play,
  Layers,
  Sparkles,
  FileArchive,
  X,
  Heart,
} from 'lucide-react';
import { getLastReadManga } from '../utils/storage';

export default function LibraryView({
  mangas,
  progressMap,
  favorites,
  onToggleFavorite,
  onSelectManga,
  onContinueReading,
  onOpenLocalFiles,
  loadingLocal,
  localError,
  onClearLocalError,
}) {
  const [query, setQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  const favSet = new Set(favorites || []);

  const lastRead = getLastReadManga(progressMap);
  const lastReadManga = lastRead
    ? mangas.find((m) => m.id === lastRead.mangaId)
    : null;
  const lastReadChapterIndex = lastReadManga
    ? lastReadManga.chapters.findIndex((c) => c.id === lastRead.chapterId)
    : -1;

  const filteredMangas = mangas
    .filter((manga) => {
      if (onlyFavorites && !favSet.has(manga.id)) return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        manga.title.toLowerCase().includes(q) ||
        manga.author.toLowerCase().includes(q) ||
        manga.genres.some((g) => g.toLowerCase().includes(q))
      );
    })
    .sort((a, b) => {
      const aFav = favSet.has(a.id) ? 1 : 0;
      const bFav = favSet.has(b.id) ? 1 : 0;
      return bFav - aFav;
    });

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragActive(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onOpenLocalFiles(e.dataTransfer.files);
    }
  };

  return (
    <div
      className="min-h-screen bg-obsidian-950 text-zinc-100 pb-20"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drag overlay */}
      {dragActive && (
        <div className="fixed inset-0 z-50 bg-obsidian-950/90 backdrop-blur-md flex items-center justify-center p-6 pointer-events-none">
          <div className="border-2 border-dashed border-rose-500 rounded-3xl p-12 text-center max-w-md bg-obsidian-900/80 shadow-2xl">
            <FileArchive className="w-16 h-16 text-rose-500 mx-auto mb-4 animate-bounce" />
            <h3 className="text-2xl font-bold text-white mb-2">
              Suelta tu manga aquí
            </h3>
            <p className="text-zinc-400 text-sm">
              Compatible con archivos <span className="text-rose-400 font-semibold">.cbz</span>,{' '}
              <span className="text-rose-400 font-semibold">.zip</span> o múltiples imágenes
            </p>
          </div>
        </div>
      )}

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-obsidian-950/90 backdrop-blur-xl border-b border-white/5 safe-pt">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-rose-700 flex items-center justify-center shadow-lg shadow-rose-500/25 shrink-0">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-extrabold tracking-tight leading-none">
                Pushito <span className="text-rose-500">Manga</span>
              </h1>
              <p className="text-[11px] text-zinc-400 font-medium mt-0.5">
                Lector en Español
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept=".cbz,.zip,image/*"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) {
                  onOpenLocalFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={loadingLocal}
              className="flex items-center gap-2 px-3 sm:px-3.5 py-2 min-h-[40px] rounded-xl bg-obsidian-800 hover:bg-obsidian-700 border border-white/10 text-xs sm:text-sm font-semibold text-zinc-100 transition-all active:scale-95 disabled:opacity-50"
            >
              <Upload className="w-4 h-4 text-rose-400" />
              <span className="hidden sm:inline">
                {loadingLocal ? 'Cargando...' : 'Abrir .CBZ / Imágenes'}
              </span>
              <span className="sm:hidden">
                {loadingLocal ? '...' : 'Abrir .CBZ'}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-7">
        {/* Error alert for local files */}
        {localError && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-200 text-sm">
            <span>{localError}</span>
            <button
              onClick={onClearLocalError}
              className="p-1 hover:bg-rose-500/20 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Continue Reading Banner */}
        {lastReadManga && lastReadChapterIndex >= 0 && (
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-obsidian-900 via-obsidian-800 to-obsidian-900 border border-white/10 p-4 sm:p-6 shadow-xl">
            <div className="absolute -right-10 -top-10 w-56 h-56 bg-rose-500/10 blur-3xl rounded-full pointer-events-none" />
            <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-5">
              <div className="flex items-center gap-4">
                {lastReadManga.cover && (
                  <img
                    src={lastReadManga.cover}
                    alt={lastReadManga.title}
                    className="w-16 h-24 object-cover rounded-xl shadow-lg border border-white/10 shrink-0"
                  />
                )}
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-400 mb-1">
                    <Sparkles className="w-3.5 h-3.5" />
                    Seguir leyendo
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
                    {lastReadManga.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-zinc-400 mt-1">
                    {lastReadManga.chapters[lastReadChapterIndex].title} • Página{' '}
                    {(lastRead.pageIndex || 0) + 1}
                    {lastRead.totalPages ? ` / ${lastRead.totalPages}` : ''}
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  onContinueReading(
                    lastReadManga,
                    lastReadChapterIndex,
                    lastRead.pageIndex || 0
                  )
                }
                className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/25 transition active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                Continuar lectura
              </button>
            </div>
          </section>
        )}

        {/* Search, Filter Tabs & Stats */}
        <section className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="flex items-center justify-between sm:justify-start gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                Biblioteca
              </h2>
              <p className="text-xs sm:text-sm text-zinc-400">
                {filteredMangas.length}{' '}
                {filteredMangas.length === 1 ? 'manga' : 'mangas'}
              </p>
            </div>

            <div className="inline-flex p-1 rounded-xl bg-obsidian-900 border border-white/10">
              <button
                onClick={() => setOnlyFavorites(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  !onlyFavorites
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                Todos
              </button>
              <button
                onClick={() => setOnlyFavorites(true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  onlyFavorites
                    ? 'bg-rose-600 text-white shadow'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
                Favoritos
              </button>
            </div>
          </div>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar manga, autor o género..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian-900 border border-white/10 focus:border-rose-500/60 focus:outline-none text-sm text-zinc-100 placeholder-zinc-500 transition"
            />
          </div>
        </section>

        {/* Manga Grid */}
        {filteredMangas.length === 0 ? (
          <div className="rounded-3xl bg-obsidian-900/70 border border-white/5 p-12 text-center">
            <BookOpen className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-zinc-200">
              {onlyFavorites
                ? 'Aún no tienes favoritos'
                : 'No se encontraron mangas'}
            </h3>
            <p className="text-sm text-zinc-400 mt-1 max-w-md mx-auto">
              {onlyFavorites
                ? 'Toca el corazón en cualquier manga para fijarlo en tus favoritos.'
                : query
                ? 'Prueba con otro término de búsqueda.'
                : 'Añade mangas en public/mangas/ o abre un archivo .cbz local.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-5">
            {filteredMangas.map((manga) => {
              const prog = progressMap[manga.id];
              const readCount = prog?.readChapters?.length || 0;
              const isFav = favSet.has(manga.id);

              return (
                <div
                  key={manga.id}
                  onClick={() => onSelectManga(manga)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectManga(manga);
                    }
                  }}
                  className="group cursor-pointer text-left flex flex-col rounded-2xl bg-obsidian-900/80 border border-white/5 hover:border-rose-500/40 overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-rose-950/30"
                >
                  <div className="relative aspect-[2/3] w-full overflow-hidden bg-obsidian-800">
                    {manga.cover ? (
                      <img
                        src={manga.cover}
                        alt={manga.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <BookOpen className="w-10 h-10" />
                      </div>
                    )}

                    {/* Gradient overlay */}
                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-obsidian-950 via-obsidian-950/60 to-transparent" />

                    {/* Favorite button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(manga.id);
                      }}
                      className={`absolute top-2 left-2 w-8 h-8 rounded-lg backdrop-blur-md border flex items-center justify-center transition active:scale-90 ${
                        isFav
                          ? 'bg-rose-600/90 border-rose-400/50 text-white'
                          : 'bg-obsidian-950/70 border-white/10 text-zinc-300 hover:text-rose-400'
                      }`}
                      title={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                    >
                      <Heart
                        className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`}
                      />
                    </button>

                    {/* Chapter count badge */}
                    <div className="absolute top-2 right-2 px-2 py-1 rounded-lg bg-obsidian-950/80 backdrop-blur-md border border-white/10 text-[11px] font-bold text-zinc-100 flex items-center gap-1">
                      <Layers className="w-3 h-3 text-rose-400" />
                      {manga.chapterCount}
                    </div>

                    {/* Progress pill */}
                    {readCount > 0 && (
                      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-rose-600/90 text-[10px] font-bold text-white">
                        {readCount}/{manga.chapterCount} leídos
                      </div>
                    )}
                  </div>

                  <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-sm text-zinc-100 group-hover:text-rose-400 transition line-clamp-2 leading-snug">
                        {manga.title}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-1 truncate">
                        {manga.author}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
