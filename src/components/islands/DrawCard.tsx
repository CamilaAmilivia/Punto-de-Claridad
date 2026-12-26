import { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import * as m from 'motion/react-m';
import type { Arcana } from '@/data/content';
import { Motion } from './Motion';

const face = 'absolute inset-0 size-full rounded-[5.5%] [backface-visibility:hidden]';

function shuffle<T>(items: T[]) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function DrawCard({ arcana }: { arcana: Arcana[] }) {
  const [deck, setDeck] = useState(arcana);
  const [picked, setPicked] = useState<number | null>(null);
  const card = picked === null ? null : deck[picked];

  // Se mezcla en el momento de elegir: así el HTML del servidor y el del navegador coinciden.
  const pick = (index: number) => {
    if (picked !== null) return;
    setDeck(shuffle(arcana));
    setPicked(index);
  };

  return (
    <Motion>
      <div className="grid items-center gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-16">
        <div className="flex justify-center gap-3 sm:gap-6" role="group" aria-label="Tres cartas boca abajo">
          {deck.map((_, index) => {
            const open = picked === index;
            const dimmed = picked !== null && !open;
            return (
              <m.button
                key={index}
                type="button"
                onClick={() => pick(index)}
                disabled={picked !== null}
                aria-label={open && card ? `Tu carta: ${card.name}` : `Dar vuelta la carta ${index + 1}`}
                initial={{ opacity: 0, y: 80, rotate: 0 }}
                whileInView={{ opacity: 1, y: 0, rotate: (index - 1) * 5 }}
                viewport={{ once: true, amount: 0.3 }}
                whileHover={picked === null ? { y: -16 } : undefined}
                transition={{ type: 'spring', stiffness: 110, damping: 15, delay: picked === null ? index * 0.06 : 0 }}
                className="w-[30%] max-w-52 rounded-[5.5%] [perspective:1200px] disabled:cursor-default"
              >
                <m.span
                  className="relative block aspect-[480/825] [transform-style:preserve-3d]"
                  animate={{ rotateY: open ? 180 : 0, scale: open ? 1.08 : dimmed ? 0.92 : 1, opacity: dimmed ? 0.35 : 1 }}
                  transition={{ type: 'spring', stiffness: 60, damping: 13 }}
                >
                  <img src="/img/carta-dorso.webp" alt="" width={480} height={825} loading="lazy" decoding="async" className={face} />
                  {open && card && <img src={`/img/carta-${card.id}.webp`} alt="" width={480} height={825} className={`${face} [transform:rotateY(180deg)]`} />}
                </m.span>
              </m.button>
            );
          })}
        </div>

        <div aria-live="polite" className="min-h-64">
          <AnimatePresence mode="wait" initial={false}>
            <m.div key={card?.id ?? 'inicio'} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, transition: { delay: card ? 0.45 : 0, duration: 0.5 } }} exit={{ opacity: 0, y: -12, transition: { duration: 0.2 } }}>
              {card ? (
                <>
                  <h2 className="titulo text-5xl leading-none md:text-6xl">{card.name}</h2>
                  <p className="mt-5 max-w-md text-lg">{card.message}</p>
                  <p className="mt-4 max-w-md text-lavanda">{card.question}</p>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <a href="#reservar" className="boton boton-lleno">Reservar lectura</a>
                    <button type="button" onClick={() => setPicked(null)} className="boton boton-linea">Volver a mezclar</button>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="titulo text-5xl leading-none md:text-6xl">Sacá tu carta de hoy</h2>
                  <p className="mt-5 max-w-md text-lg text-bruma">Pensá en algo que te esté dando vueltas y elegí una de las tres. La primera que te llame está bien.</p>
                </>
              )}
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </Motion>
  );
}
