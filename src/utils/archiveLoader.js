import JSZip from 'jszip';

const IMAGE_REGEX = /\.(jpg|jpeg|png|webp|gif|avif|svg)$/i;
const naturalCollator = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

function getMimeType(filename) {
  const ext = filename.split('.').pop()?.toLowerCase();
  const map = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
    svg: 'image/svg+xml',
  };
  return map[ext] || 'image/jpeg';
}

export async function extractImagesFromArchiveBlob(blobOrArrayBuffer) {
  const zip = await JSZip.loadAsync(blobOrArrayBuffer);
  const imageEntries = [];

  zip.forEach((relativePath, zipEntry) => {
    if (
      !zipEntry.dir &&
      !relativePath.startsWith('__MACOSX/') &&
      !relativePath.split('/').pop().startsWith('.') &&
      IMAGE_REGEX.test(relativePath)
    ) {
      imageEntries.push({ path: relativePath, entry: zipEntry });
    }
  });

  imageEntries.sort((a, b) => naturalCollator.compare(a.path, b.path));

  const urls = [];
  for (const item of imageEntries) {
    const rawBlob = await item.entry.async('blob');
    const typedBlob = new Blob([rawBlob], { type: getMimeType(item.path) });
    urls.push(URL.createObjectURL(typedBlob));
  }
  return urls;
}

export async function loadArchiveUrlPages(archiveUrl) {
  const response = await fetch(archiveUrl);
  if (!response.ok) {
    throw new Error(`No se pudo descargar el capítulo (${response.status})`);
  }
  const buffer = await response.arrayBuffer();
  return extractImagesFromArchiveBlob(buffer);
}

export async function loadLocalFilesAsManga(fileList) {
  const files = Array.from(fileList || []);
  if (files.length === 0) return null;

  // Case 1: Single CBZ / ZIP file
  const archiveFile = files.find((f) => /\.(cbz|zip)$/i.test(f.name));
  if (archiveFile) {
    const pages = await extractImagesFromArchiveBlob(archiveFile);
    if (pages.length === 0) {
      throw new Error('El archivo comprimido no contiene imágenes válidas.');
    }
    const cleanTitle = archiveFile.name.replace(/\.(cbz|zip)$/i, '');
    return {
      manga: {
        id: `local-${Date.now()}`,
        title: cleanTitle,
        author: 'Archivo local',
        description: 'Cargado directamente en el navegador.',
        genres: ['Local'],
        status: 'Local',
        cover: pages[0],
        chapterCount: 1,
        chapters: [
          {
            id: 'local-ch-1',
            title: cleanTitle,
            type: 'images',
            pageCount: pages.length,
            pages,
            isBlobUrls: true,
          },
        ],
      },
      chapterIndex: 0,
    };
  }

  // Case 2: Multiple image files (or folder of images)
  const imageFiles = files
    .filter((f) => IMAGE_REGEX.test(f.name))
    .sort((a, b) => naturalCollator.compare(a.webkitRelativePath || a.name, b.webkitRelativePath || b.name));

  if (imageFiles.length === 0) {
    throw new Error('No se encontraron imágenes (.jpg, .png, .webp) ni archivos .cbz/.zip.');
  }

  const pages = imageFiles.map((f) => URL.createObjectURL(f));
  const folderName =
    imageFiles[0].webkitRelativePath?.split('/')[0] || 'Lectura local';

  return {
    manga: {
      id: `local-${Date.now()}`,
      title: folderName,
      author: 'Archivos locales',
      description: 'Imágenes cargadas desde tu dispositivo.',
      genres: ['Local'],
      status: 'Local',
      cover: pages[0],
      chapterCount: 1,
      chapters: [
        {
          id: 'local-ch-1',
          title: `${folderName} (${pages.length} págs.)`,
          type: 'images',
          pageCount: pages.length,
          pages,
          isBlobUrls: true,
        },
      ],
    },
    chapterIndex: 0,
  };
}
