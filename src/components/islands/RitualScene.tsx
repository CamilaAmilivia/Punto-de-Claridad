import { useRef } from 'react';
import { useReducedMotion, useScroll, useTransform } from 'motion/react';
import * as m from 'motion/react-m';
import { Motion } from './Motion';
import { LoopVideo } from './LoopVideo';

export default function RitualScene() {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], still ? [1, 1] : [1.22, 1]);

  return (
    <Motion>
      <div ref={ref} className="absolute inset-0 overflow-hidden">
        <m.div style={{ scale }} className="absolute inset-0">
          <LoopVideo name="ritual" width={1280} height={720} />
        </m.div>
      </div>
    </Motion>
  );
}
