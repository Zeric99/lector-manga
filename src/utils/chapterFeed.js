export async function updateSequentialChapters(manga) {
  if (!manga.chapterFeed) return manga;

  try {
    const feedUrl = new URL(manga.chapterFeed);
    if (feedUrl.protocol !== 'https:') return manga;
    const response = await fetch(feedUrl, {
      cache: 'no-cache',
      signal: AbortSignal.timeout(3500),
    });
    if (!response.ok) return manga;

    const { mangaId, chapterCount } = await response.json();
    if (mangaId !== manga.id || !Number.isSafeInteger(chapterCount) ||
        chapterCount <= manga.chapters.length || chapterCount > 9999) {
      return manga;
    }

    const chapters = [...manga.chapters];
    for (let number = chapters.length + 1; number <= chapterCount; number++) {
      const id = `Capítulo ${String(number).padStart(3, '0')}`;
      chapters.push({
        id,
        title: id,
        type: 'archive',
        archiveUrl: new URL(encodeURIComponent(`${id}.cbz`), feedUrl).href,
        pageCount: null,
        pages: [],
      });
    }
    return { ...manga, chapterCount, chapters };
  } catch {
    return manga;
  }
}
