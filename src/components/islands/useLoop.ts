import { useEffect, useState, type RefObject } from 'react';

const THEME_EVENT = 'modo:cambio';

/** Con "reducir movimiento" o ahorro de datos activos quedan los pósters, sin video. */
function prefersStill() {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  return Boolean(saveData) || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Reproduce un video sólo cuando hace falta: visible en pantalla y, con trigger "hover",
 * bajo el puntero o con foco. No descarga nada hasta la primera reproducción
 * y elige el archivo según el modo (día o noche) y el ancho de pantalla.
 */
export function useLoop(ref: RefObject<HTMLVideoElement | null>, name: string, mobileName: string | undefined, trigger: 'view' | 'hover', themed: boolean) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video || prefersStill()) return;
    const host = trigger === 'hover' ? video.closest<HTMLElement>('[data-loop-host]') : null;
    const needsHover = Boolean(host) && matchMedia('(hover: hover)').matches;
    let visible = false;
    let active = !needsHover;

    const update = () => {
      if (!visible || !active) return video.pause();
      if (!video.hasAttribute('src')) {
        const file = mobileName && matchMedia('(max-width: 767.98px)').matches ? mobileName : name;
        const suffix = themed && document.documentElement.dataset.theme === 'dia' ? '-dia' : '';
        const ext = video.canPlayType('video/webm; codecs="vp9"') ? 'webm' : 'mp4';
        video.src = `/videos/${file}${suffix}.${ext}`;
      }
      // El navegador puede negar el autoplay (modo ahorro de batería): queda el póster.
      video.play().catch(() => {});
    };
    const onTheme = () => {
      // Suelta el video del modo anterior: mientras llega el nuevo se ve su póster.
      setReady(false);
      video.removeAttribute('src');
      video.load();
      update();
    };
    const on = () => { active = true; update(); };
    const off = () => { active = false; update(); };
    const onPlaying = () => setReady(true);

    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }, { rootMargin: '10%' });
    observer.observe(video);
    video.addEventListener('playing', onPlaying);
    if (themed) window.addEventListener(THEME_EVENT, onTheme);
    if (needsHover && host) {
      host.addEventListener('pointerenter', on);
      host.addEventListener('pointerleave', off);
      host.addEventListener('focusin', on);
      host.addEventListener('focusout', off);
    }
    return () => {
      observer.disconnect();
      video.removeEventListener('playing', onPlaying);
      window.removeEventListener(THEME_EVENT, onTheme);
      host?.removeEventListener('pointerenter', on);
      host?.removeEventListener('pointerleave', off);
      host?.removeEventListener('focusin', on);
      host?.removeEventListener('focusout', off);
    };
  }, [ref, name, mobileName, trigger, themed]);

  return ready;
}
