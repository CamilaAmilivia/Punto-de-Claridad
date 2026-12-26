# Guía de videos

La landing ya funciona con loops 3D propios, generados en `tools/video`. Se pueden reemplazar uno por uno sin tocar código: alcanza con respetar los nombres.

## Archivos

Cada video necesita tres archivos: `public/videos/<nombre>.webm`, `public/videos/<nombre>.mp4` y el póster `public/img/<nombre>.webp`.

| Nombre | Dónde aparece | Tamaño | Duración | Peso máximo (webm) |
| --- | --- | --- | --- | --- |
| `hero` | Portada en escritorio | 1920×1080 | 8 s | 4 MB |
| `hero-mobile` | Portada en celular | 900×1350 | 8 s | 2,4 MB |
| `ritual` | "No venimos a adivinar" | 1600×900 | 8 s | 2,5 MB |
| `amor`, `proposito`, `crecimiento`, `guia` | Tarjetas de temas | 720×1232 | 5 s | 1,3 MB |

`hero`, `hero-mobile` y `ritual` tienen además su versión de **modo día**, con `-dia` al final, por ejemplo `hero-dia.webm`. Las tarjetas usan la misma carta en los dos modos. Son las mismas medidas. Se descarga sólo la del modo activo.

## Composición

- **Símbolos**: la portada lleva la rueda con los 12 signos, lunas y cartas. Las tarjetas son cartas ilustradas: corazón (`amor`), faroles y camino (`proposito`), mano y llave (`crecimiento`), puerta y sendero (`guia`).
- **hero**: lo importante a la derecha. El 45 % izquierdo tiene que quedar casi negro, porque ahí va el texto.
- **hero-mobile**: lo importante en la mitad de arriba. La mitad de abajo, oscura.
- **ritual**: objeto al centro o a la derecha, izquierda oscura.
- **Tarjetas**: la carta completa con su marco, sin texto. El texto va debajo, en la página.

## Prompts para generarlos con IA

Conviene un generador de imagen a video: primero se hace la imagen fija, se elige la mejor y después se anima. Así todos comparten estilo. Para el loop, usar la misma imagen como primer y último cuadro si la herramienta lo permite.

Estilo común, para pegar al final de cada prompt:

> Deep black background, violet and lavender light, white highlights, cinematic macro, shallow depth of field, floating dust, no text, no logos, seamless loop, locked camera.

Para la versión de día, misma imagen base y este estilo en lugar del anterior:

> Bright pale lavender sky, soft white clouds, deep violet subjects, airy daylight, shallow depth of field, no text, no logos, seamless loop, locked camera.

En esas, donde dice "oscuro" va "claro y vacío".

**hero**
> A large glowing zodiac wheel with the twelve signs and a detailed moon at its center, eight moon phases around it, a fan of five ornate tarot cards floating in front. The wheel turns very slowly and the middle card flips once. All subjects on the right half, left half almost black.

**hero-mobile**
> Same scene, vertical 2:3 framing, zodiac wheel and cards in the upper half, lower half fading to black.

**ritual**
> Extreme close-up of an ornate sun tarot card with engraved metallic lines, tilting slowly while violet light sweeps across its surface.

**amor**
> Vintage engraved tarot card illustration, aged parchment border with gold filigree, arched window, an anatomical heart repaired with glowing gold veins, climbing roses on both sides, gentle heartbeat.

**proposito**
> Vintage engraved tarot card illustration, aged parchment border with gold filigree, arched window, two glowing lanterns hanging from a tree, a winding stone path toward a sunrise over violet mountains.

**crecimiento**
> Vintage engraved tarot card illustration, aged parchment border with gold filigree, arched window, an open hand reaching for a floating golden key, crescent moon above, violet flowers.

**guia**
> Vintage engraved tarot card illustration, aged parchment border with gold filigree, arched window, a stone archway with an open door, a luminous path flowing down the steps, white climbing flowers.

Pedir movimiento lento y poca acción: un fondo rápido compite con el texto y pesa más. Antes de publicar, revisar que la licencia del plan permita uso comercial.

## Si filmás con el celular

- 4K a 60 fps, trípode, exposición bloqueada y fondo de tela negra.
- Una sola luz violeta de costado y una blanca chica desde atrás.
- Buenas tomas: dar vuelta una carta, mezclar el mazo, humo, un cristal girando.
- Bajar la velocidad al 50 % en la edición.

## Exportar

Instalar ffmpeg una vez con `brew install ffmpeg`. Ejemplo para `hero`; en los demás cambian el nombre y las medidas:

```bash
ffmpeg -i original.mov -t 8 -an -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30" -c:v libvpx-vp9 -crf 36 -b:v 0 -row-mt 1 public/videos/hero.webm
ffmpeg -i original.mov -t 8 -an -vf "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30" -c:v libx264 -crf 26 -preset slow -pix_fmt yuv420p -movflags +faststart public/videos/hero.mp4
ffmpeg -i public/videos/hero.mp4 -frames:v 1 -c:v libwebp -quality 80 public/img/hero.webp
```

`-an` quita el audio: los navegadores bloquean la reproducción automática con sonido. El póster es el primer cuadro, así no hay salto cuando arranca el video. Si el archivo se pasa de peso, subir `-crf` de a 2.

## Volver a renderizar los loops actuales

Las escenas 3D están en `tools/video/src/main.js` y las cartas ilustradas en `tools/video/src/illustrations.js`. Usa Google Chrome instalado.

```bash
cd tools/video
pnpm install
pnpm render
pnpm render hero,ritual
```

## Cómo se cuida la velocidad

- El póster se ve primero; el video se pide después y sólo si está en pantalla.
- En las tarjetas, el video baja recién al pasar el mouse (en el celular, al verse).
- Fuera de pantalla, el video se pausa.
- Con "reducir movimiento" o ahorro de datos activado, quedan los pósters.

## Video de presentación

Muestra la página real en una notebook y un celular sobre una mesa de madera, de noche, con velas y cristales. Con el sitio andando en `http://localhost:4329`, desde `tools/video`:

```bash
pnpm capture
```

```bash
pnpm render horizontal --mockup
```

```bash
pnpm render vertical --mockup
```

El primer comando graba la página como esté en ese momento; hay que repetirlo si cambia el diseño. Los videos quedan en `tools/video/out`. La luz se calcula rayo por rayo, así que cada video tarda unos 35 minutos. Para revisar cuadros sueltos antes de exportar, por ejemplo en los segundos 1 y 14:

```bash
pnpm render horizontal --mockup --still --q 't=1,14'
```

La mesa, el mantel, las velas y los cristales están en `tools/video/src/set.js`; la cámara y las luces, en `tools/video/src/mockup.js`; y el recorrido por la página en `tools/video/capture.mjs`.
