import type { ReactNode } from 'react';
import * as m from 'motion/react-m';
import { Motion } from './Motion';

export default function Reveal({ children }: { children?: ReactNode }) {
  return (
    <Motion>
      <m.div initial={{ opacity: 0, y: 36 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.35 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}>
        {children}
      </m.div>
    </Motion>
  );
}
