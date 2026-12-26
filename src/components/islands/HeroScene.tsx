import { useRef } from 'react';
import { useReducedMotion, useScroll, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { Motion } from './Motion';
import { LoopVideo } from './LoopVideo';

export default function HeroScene() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], ['0%', still ? '0%' : '18%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1, still ? 1 : 1.12]);

  return (
    <Motion>
      <div ref={ref} className="absolute inset-x-0 top-14 h-[62svh] overflow-hidden md:top-0 md:h-full">
        <m.div style={{ y, scale }} className="absolute inset-0 origin-top">
          <LoopVideo name="hero" mobileName="hero-mobile" priority width={1600} height={900} className="object-top md:object-right" />
        </m.div>
        <div className="absolute inset-0 bg-linear-to-t from-noche from-3% via-noche/75 via-28% to-transparent to-55% md:bg-linear-to-r md:from-noche md:from-10% md:via-noche/55 md:via-40% md:to-transparent md:to-65%" />
      </div>
    </Motion>
  );
}
