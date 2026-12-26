import * as m from 'motion/react-m';
import type { Topic } from '@/data/content';
import { Motion } from './Motion';
import { LoopVideo } from './LoopVideo';
import { chooseTopic } from './topicStore';

const list = { show: { transition: { staggerChildren: 0.1 } } };
const item = {
  hide: { opacity: 0, y: 48, rotate: 3 },
  show: { opacity: 1, y: 0, rotate: 0, transition: { type: 'spring' as const, stiffness: 90, damping: 16 } },
};

export default function Topics({ topics }: { topics: Topic[] }) {
  return (
    <Motion>
      <m.ul initial="hide" whileInView="show" viewport={{ once: true, amount: 0.25 }} variants={list} className="grid grid-cols-2 gap-x-4 gap-y-10 md:gap-x-7 lg:grid-cols-4">
        {topics.map((topic) => (
          <m.li key={topic.id} variants={item} whileHover={{ y: -10 }} whileTap={{ scale: 0.98 }}>
            <a href="#reservar" data-loop-host onClick={() => chooseTopic(topic.id)} className="group block rounded-xl">
              <span className="relative block aspect-[900/1540] overflow-hidden rounded-[5%] shadow-[0_24px_60px_-20px_rgb(8_2_30/0.75)] transition-shadow duration-500 group-hover:shadow-[0_30px_80px_-16px_rgb(124_77_255/0.65)]">
                <LoopVideo name={topic.id} themed={false} trigger="hover" width={720} height={1232} />
              </span>
              <span className="block pt-5">
                <span className="block font-display text-xl leading-tight md:text-2xl">{topic.title}</span>
                <span className="mt-2 block text-sm leading-snug text-lavanda">{topic.symbols}</span>
                <span className="mt-2 hidden text-sm leading-snug text-bruma sm:block">{topic.text}</span>
              </span>
            </a>
          </m.li>
        ))}
      </m.ul>
    </Motion>
  );
}
