import type { ReactNode } from 'react';
import { LazyMotion, MotionConfig } from 'motion/react';

const features = () => import('./motionFeatures').then((m) => m.default);

/** Carga Motion en diferido y respeta "reducir movimiento" del sistema en todas las islas. */
export function Motion({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={features} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
