import React, { useState } from 'react';
import {
  ArrowLeft,
  Play,
  ArrowUpDown,
  CheckCircle2,
  BookOpen,
  FileArchive,
  Images,
} from 'lucide-react';

export default function MangaDetailView({
  manga,
  progress,
  onBack,
  onReadChapter,
}) {
  const [descending, setDescending] = useState(false);

  const readSet = new Set(progress?.readChapters || []);
  const savedChapterIdx = progress?.chapterId
    ? manga.chapters.findIndex((c) => c.id === progress.chapterId)
    : -1;

  const startChapterIdx = savedChapterIdx >= 0 ? savedChapterIdx : 0;
  const startPageIdx = savedChapterIdx >= 0 ? progress.pageIndex || 0 : 0;

  const indexedChapters = manga.chapters.map((chapter, index) => ({
    chapter,
    index,
  }));
  const displayedChapters = descending
    ? [...indexedChapters].reverse()
    : indexedChapters;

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
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[42px] rounded-xl bg-obsidian-900/80 hover:bg-obsidian-800 border border-white/10 text-sm font-semibold text-zinc-200 transition active:scale-95 mb-5"
          >
            <ArrowLeft className="w-4 h-4" />
            Biblioteca
          </button>

          <div className="flex flex-col sm:flex-row gap-6 sm:gap-8 items-start">
            {/* Cover */}
            <div className="w-40 sm:w-52 aspect-[2/3] rounded-2xl overflow-hidden bg-obsidian-800 border border-white/10 shadow-2xl shrink-0 mx-auto sm:mx-0">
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
            <div className="flex-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-3">
                <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-bold">
                  {manga.status}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300 text-xs font-semibold">
                  {manga.language || 'Español'}
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
                {manga.title}
              </h1>
              <p className="text-sm font-medium text-zinc-400 mt-1.5">
                Por <span className="text-zinc-200">{manga.author}</span>
              </p>

              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed mt-4 max-w-2xl">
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
                  className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm shadow-lg shadow-rose-600/25 transition active:scale-95"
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

      {/* Chapters List */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">
            Capítulos ({manga.chapters.length})
          </h2>
          <button
            onClick={() => setDescending((d) => !d)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-obsidian-900 hover:bg-obsidian-800 border border-white/10 text-xs font-semibold text-zinc-300 transition"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-rose-400" />
            {descending ? 'Más recientes primero' : 'Orden ascendente'}
          </button>
        </div>

        <div className="space-y-2">
          {displayedChapters.map(({ chapter, index }) => {
            const isRead = readSet.has(chapter.id);
            const isCurrent = progress?.chapterId === chapter.id;

            return (
              <button
                key={chapter.id}
                onClick={() =>
                  onReadChapter(index, isCurrent ? progress.pageIndex || 0 : 0)
                }
                className={`w-full flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl border transition text-left ${
                  isCurrent
                    ? 'bg-rose-500/10 border-rose-500/40 hover:bg-rose-500/15'
                    : 'bg-obsidian-900/70 border-white/5 hover:border-white/15 hover:bg-obsidian-800/80'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      isRead
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : isCurrent
                        ? 'bg-rose-500/20 text-rose-400'
                        : 'bg-obsidian-800 text-zinc-400'
                    }`}
                  >
                    {isRead ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : chapter.type === 'archive' ? (
                      <FileArchive className="w-4 h-4" />
                    ) : (
                      <Images className="w-4 h-4" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p
                      className={`font-semibold text-sm sm:text-base truncate ${
                        isRead ? 'text-zinc-400' : 'text-zinc-100'
                      }`}
                    >
                      {chapter.title}
                    </p>
                    <p className="text-xs text-zinc-500">
                      {chapter.pageCount
                        ? `${chapter.pageCount} páginas`
                        : 'Archivo comprimido (.CBZ / .ZIP)'}
                      {isCurrent &&
                        ` • Vas por la pág. ${(progress.pageIndex || 0) + 1}`}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold text-rose-400 shrink-0">
                  Leer →
                </span>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
