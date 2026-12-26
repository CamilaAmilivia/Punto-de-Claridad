// Puente mínimo entre islas: el tema elegido llega al formulario aunque todavía no haya hidratado.
const EVENT = 'tema:elegido';

export function chooseTopic(id: string) {
  document.documentElement.dataset.tema = id;
  window.dispatchEvent(new Event(EVENT));
}

export function onTopic(callback: (id: string) => void) {
  const read = () => {
    const id = document.documentElement.dataset.tema;
    if (id) callback(id);
  };
  read();
  window.addEventListener(EVENT, read);
  return () => window.removeEventListener(EVENT, read);
}
