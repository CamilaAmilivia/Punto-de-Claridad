import { useRef } from 'react';
import { useLoop } from './useLoop';

type Props = {
  /** Nombre base: usa /img/<name>.webp y /videos/<name>.webm|mp4, con sufijo -dia en modo día. */
  name: string;
  mobileName?: string;
  trigger?: 'view' | 'hover';
  priority?: boolean;
  /** Si tiene versión propia para el modo día. */
  themed?: boolean;
  width: number;
  height: number;
  className?: string;
};

export function LoopVideo({ name, mobileName, trigger = 'view', priority = false, themed = true, width, height, className = '' }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const ready = useLoop(ref, name, mobileName, trigger, themed);
  const fill = `absolute inset-0 size-full object-cover ${className}`;

  return (
    <div className="absolute inset-0" aria-hidden="true">
      {/* Siempre "lazy": así no baja el póster del modo oculto. El de la portada se precarga en Base.astro. */}
      {(themed ? ['', '-dia'] : ['']).map((suffix) => (
        <picture key={suffix} className={!themed ? undefined : suffix ? 'solo-dia' : 'solo-noche'}>
          {mobileName && <source media="(max-width: 767.98px)" srcSet={`/img/${mobileName}${suffix}.webp`} />}
          <img src={`/img/${name}${suffix}.webp`} width={width} height={height} alt="" className={fill} decoding="async" loading="lazy" fetchPriority={priority ? 'high' : 'auto'} />
        </picture>
      ))}
      <video ref={ref} muted loop playsInline disablePictureInPicture preload="none" tabIndex={-1} className={`${fill} ${ready ? 'opacity-100 transition-opacity duration-700' : 'opacity-0'}`} />
    </div>
  );
}
