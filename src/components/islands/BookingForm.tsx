import { useEffect, useState, type SubmitEvent } from 'react';
import * as m from 'motion/react-m';
import type { Topic } from '@/data/content';
import { Motion } from './Motion';
import { onTopic } from './topicStore';

const field = 'mt-2 w-full rounded-lg border border-lavanda/35 bg-noche/70 px-4 text-base text-luz transition-colors placeholder:text-bruma/70 hover:border-lavanda/70';

export default function BookingForm({ topics, whatsapp }: { topics: Topic[]; whatsapp: string }) {
  const [topic, setTopic] = useState('');
  const [question, setQuestion] = useState('');
  const [missing, setMissing] = useState(false);
  useEffect(() => onTopic(setTopic), []);

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const phone = whatsapp.replace(/\D/g, '');
    if (!phone) return setMissing(true);

    const title = topics.find((t) => t.id === topic)?.title;
    const lines = [`Hola, quiero reservar una lectura de tarot. Tema: ${title}.`];
    if (question.trim()) lines.push(`Mi pregunta: ${question.trim()}`);
    const url = `https://wa.me/${phone}?text=${encodeURIComponent(lines.join('\n'))}`;

    // Si el navegador bloquea la pestaña nueva, WhatsApp se abre en la misma.
    const tab = window.open(url, '_blank');
    if (tab) tab.opener = null;
    else window.location.href = url;
  }

  return (
    <Motion>
      <form onSubmit={submit} className="grid gap-5">
        <label className="text-sm">
          Tema de la lectura
          <select className={`${field} h-12`} name="tema" value={topic} onChange={(e) => setTopic(e.target.value)} required>
            <option value="" disabled>Elegí un tema</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Tu pregunta (opcional)
          <textarea className={`${field} block min-h-28 py-3`} name="pregunta" maxLength={400} value={question} onChange={(e) => setQuestion(e.target.value)} />
        </label>
        <div>
          <button type="submit" className="boton boton-lleno w-full sm:w-auto">Reservar por WhatsApp</button>
          <div role="status" className="mt-4 min-h-12">
            {missing && (
              <m.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                Todavía no hay un número de WhatsApp cargado: tu pedido no se envió.
              </m.p>
            )}
          </div>
        </div>
      </form>
    </Motion>
  );
}
