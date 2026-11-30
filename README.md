# Pushito Manga — Lector de Manga en Español

Aplicación web estática optimizada para móvil y diseñada para leer manga cómodamente desde cualquier país (sin bloqueos regionales), alojada gratis en **GitHub Pages**.

## Características
- **3 modos de lectura:** Cascada / Webtoon (ideal móvil), Manga tradicional (Derecha → Izquierda) y Cómic (Izquierda → Derecha).
- **Guardado automático de progreso:** recuerda el último manga, capítulo y página exacta donde te quedaste.
- **Soporte nativo para carpetas de imágenes y archivos `.cbz` / `.zip`.**
- **Lector local (Drag & Drop):** arrastra cualquier `.cbz`, `.zip` o imágenes directamente en la web para leer al instante.
- **Modo oscuro OLED, zoom personalizado, pantalla completa y atajos de teclado.**

## Cómo añadir nuevos mangas
Coloca cada manga dentro de `public/mangas/<nombre-del-manga>/`:

```text
public/mangas/
  one-piece/
    cover.jpg          (opcional, portada)
    info.json          (opcional: title, author, description, genres, status)
    Capitulo 01/
      001.jpg
      002.jpg
    Capitulo 02.cbz    (también puedes dejar capítulos directamente en .cbz o .zip)
```

Al ejecutar `npm run build`, el script `scripts/index-mangas.mjs` escanea automáticamente la carpeta, genera `catalog.json` y compila la web en `docs/`. Al hacer `git push` a `main`, GitHub Pages publica los cambios automáticamente.
