# Punto de Claridad

Landing de lecturas de tarot. Astro genera HTML estático y React + Motion se cargan sólo en las partes animadas.

## Uso

Requiere Node 22.23 o superior. El proyecto fija 24.22.1 en `.node-version`: con fnm alcanza con `fnm use`.

```bash
pnpm install
pnpm dev
pnpm build
pnpm preview
```

## Dónde está cada cosa

| Quiero cambiar | Archivo |
| --- | --- |
| Textos, temas, cartas | `src/data/content.ts` |
| Colores y tipografías | `src/styles/global.css` |
| Videos | `public/videos` y `public/img` (ver `VIDEOS.md`) |
| Animaciones | `src/components/islands` |
| Orden de las secciones | `src/pages/index.astro` |

## Antes de publicar

1. Poner el dominio real en `astro.config.mjs` (`site`).
2. Confirmar el número de `whatsapp` en `src/data/content.ts` con una reserva de prueba.
3. Reemplazar o validar los textos.
