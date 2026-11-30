import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Play,
  ArrowUpDown,
  CheckCircle2,
  Circle,
  BookOpen,
  FileArchive,
  Images,
  Search,
  Heart,
} from 'lucide-react';

export default function MangaDetailView({
  manga,
  progress,
  isFavorite,
  onToggleFavorite,
  onToggleChapterRead,
  onBack,
  onReadChapter,
}) {
  const [descending, setDescending] = useState(false);
  const [chapterQuery, setChapterQuery] = useState('');
  const [readFilter, setReadFilter] = useState('all'); // 'all' | 'unread' | 'read'

  const readSet = useMemo(
    () => new Set(progress?.readChapters || []),
    [progress]
  );

  const savedChapterIdx = progress?.chapterId
    ? manga.chapters.findIndex((c) => c.id === progress.chapterId)
    : -1;

  const startChapterIdx = savedChapterIdx >= 0 ? savedChapterIdx : 0;
  const startPageIdx = savedChapterIdx >= 0 ? progress.pageIndex || 0 : 0;

  const displayedChapters = useMemo(() => {
    const q = chapterQuery.trim().toLowerCase();
    const list = manga.chapters
      .map((chapter, index) => ({ chapter, index }))
      .filter(({ chapter }) => {
        const isRead = readSet.has(chapter.id);
        if (readFilter === 'unread' && isRead) return false;
        if (readFilter === 'read' && !isRead) return false;
        if (q && !chapter.title.toLowerCase().includes(q) && !chapter.id.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      });
    return descending ? list.reverse() : list;
  }, [manga.chapters, chapterQuery, readFilter, descending, readSet]);

  return (
    <div className="min-h-screen bg-obsidian-950 text-zinc-100 pb-20">
      {/* Blurred Hero Backdrop */}
      <div className="relative overflow-hidden border-b border-white/5 safe-pt">
        {manga.cover && (
          <div
            className="absolute inset-0 bg-cover bg-center opacity-20 blur-2xl scale-110 pointer-events-none"
            style={{ backgroundImage: `url(${manga.cover})` }}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-obsidian-950/60 via-obsidian-950/85 to-obsidian-950 pointer-events-none" />

        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-8 sm:pb-10">
          <div className="flex items-center justify-between mb-5">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-obsidian-900/80 hover:bg-obsidian-800 border border-white/10 text-sm font-semibold text-zinc-200 transition active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              Biblioteca
            </button>

            <button
              onClick={() => onToggleFavorite(manga.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl border text-sm font-semibold transition active:scale-95 ${
                isFavorite
                  ? 'bg-rose-600/20 border-rose-500/60 text-rose-300'
                  : 'bg-obsidian-900/80 border-white/10 text-zinc-300 hover:bg-obsidian-800'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFavorite ? 'fill-current text-rose-500' : ''}`} />
              <span>{isFavorite ? 'Favorito' : 'Guardar'}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
            {/* Cover */}
            <div className="w-36 sm:w-52 aspect-[2/3] rounded-2xl overflow-hidden bg-obsidian-800 border border-white/10 shadow-2xl shrink-0 mx-auto sm:mx-0">
              {manga.cover ? (
                <img
                  src={manga.cover}
                  alt={manga.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-zinc-600">
                  <BookOpen className="w-12 h-12" />
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 text-center sm:text-left w-full">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-3">
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold">
                  {manga.status}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-xs font-semibold">
                  {manga.language || 'Español'}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-xs font-semibold">
                  {readSet.size}/{manga.chapters.length} leídos
                </span>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
                {manga.title}
              </h1>
              <p className="text-sm font-medium text-zinc-400 mt-1.5">
                Por <span className="text-zinc-200">{manga.author}</span>
              </p>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed mt-3.5 max-w-2xl">
                {manga.description}
              </p>

              {manga.genres?.length > 0 && (
                <div className="flex flex-wrap justify-center sm:justify-start gap-2 mt-4">
                  {manga.genres.map((genre) => (
                    <span
                      key={genre}
                      className="px-2.5 py-1 rounded-full bg-obsidian-800/90 border border-white/5 text-xs text-zinc-300"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-6 flex flex-wrap justify-center sm:justify-start gap-3">
                <button
                  onClick={() => onReadChapter(startChapterIdx, startPageIdx)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/25 transition active:scale-95"
                >
                  <Play className="w-4 h-4 fill-current" />
                  {savedChapterIdx >= 0
                    ? `Continuar: ${manga.chapters[savedChapterIdx].title}`
                    : 'Empezar a leer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Chapters List & Filters */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Capítulos ({displayedChapters.length}
            {displayedChapters.length !== manga.chapters.length
              ? ` de ${manga.chapters.length}`
              : ''}
            )
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {/* Read status filter pills */}
            <div className="inline-flex p-1 rounded-xl bg-obsidian-900 border border-white/10">
              {[
                { id: 'all', label: 'Todos' },
                { id: 'unread', label: 'No leídos' },
                { id: 'read', label: 'Leídos' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setReadFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    readFilter === tab.id
                      ? 'bg-rose-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setDescending((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-obsidian-900 hover:bg-obsidian-800 border border-white/10 text-xs font-semibold text-zinc-300 transition active:scale-95"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-rose-400" />
              {descending ? 'Nuevos primero' : 'Antiguos primero'}
            </button>
          </div>
        </div>

        {/* Fast chapter search (especially helpful for 50+ chapters) */}
        {manga.chapters.length > 8 && (
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={chapterQuery}
              onChange={(e) => setChapterQuery(e.target.value)}
              placeholder="Ir a un capítulo (ej: 1150)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-obsidian-900 border border-white/10 focus:border-rose-500/60 focus:outline-none text-sm text-zinc-100 placeholder-zinc-500 transition"
            />
          </div>
        )}

        {displayedChapters.length === 0 ? (
          <div className="rounded-2xl bg-obsidian-900/60 border border-white/5 p-8 text-center text-sm text-zinc-400">
            No hay capítulos que coincidan con ese filtro.
          </div>
        ) : (
          <div className="space-y-2">
            {displayedChapters.map(({ chapter, index }) => {
              const isRead = readSet.has(chapter.id);
              const isCurrent = progress?.chapterId === chapter.id;

              return (
                <div
                  key={chapter.id}
                  onClick={() =>
                    onReadChapter(index, isCurrent ? progress.pageIndex || 0 : 0)
                  }
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onReadChapter(index, isCurrent ? progress.pageIndex || 0 : 0);
                    }
                  }}
                  className={`w-full cursor-pointer flex items-center justify-between gap-3 px-3.5 sm:px-4 py-3 rounded-2xl border transition text-left ${
                    isCurrent
                      ? 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/15'
                      : 'bg-obsidian-900/70 border-white/5 hover:border-white/15 hover:bg-obsidian-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isRead
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : isCurrent
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-obsidian-800 text-zinc-400'
                      }`}
                    >
                      {chapter.type === 'archive' ? (
                        <FileArchive className="w-4 h-4" />
                      ) : (
                        <Images className="w-4 h-4" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className={`font-semibold text-sm sm:text-base truncate ${
                          isRead ? 'text-zinc-500' : 'text-zinc-100'
                        }`}
                      >
                        {chapter.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {chapter.pageCount
                          ? `${chapter.pageCount} páginas`
                          : 'Archivo .CBZ / .ZIP'}
                        {isCurrent &&
                          ` • Pág. ${(progress.pageIndex || 0) + 1}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleChapterRead(manga.id, chapter.id);
                      }}
                      className={`p-2 rounded-xl transition active:scale-90 ${
                        isRead
                          ? 'text-emerald-400 hover:bg-emerald-500/15'
                          : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/10'
                      }`}
                      title={
                        isRead
                          ? 'Marcar como no leído'
                          : 'Marcar como leído'
                      }
                    >
                      {isRead ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>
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
