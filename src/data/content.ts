// Todos los textos y datos de la landing viven acá: se edita sin tocar componentes.

export const site = {
  name: 'Punto de Claridad',
  title: 'Punto de Claridad | Lecturas para mirar distinto',
  description: 'Lecturas de tarot para pensar tus vínculos, tu trabajo y tu momento. Reservá una lectura o sacá tu carta de hoy.',
  whatsapp: '5492213999686',
};

export const nav = [
  { label: 'Lecturas', href: '#lecturas' },
  { label: 'Cómo lo vivimos', href: '#enfoque' },
  { label: 'Carta de hoy', href: '#carta' },
];

export const deck = [
  { value: '78', label: 'cartas en el mazo' },
  { value: '22', label: 'arcanos mayores' },
  { value: '4', label: 'palos menores' },
];

// `symbols` explica la carta ilustrada de cada tema.
export type Topic = { id: string; title: string; symbols: string; text: string };

export const topics: Topic[] = [
  { id: 'amor', title: 'Amor y vínculos', symbols: 'El corazón: lo que se repara con oro.', text: 'Lo que das, lo que esperás y lo que no estás diciendo.' },
  { id: 'proposito', title: 'Trabajo y propósito', symbols: 'El farol: luz para el próximo paso.', text: 'Un cambio, una oferta o las ganas de empezar de nuevo.' },
  { id: 'crecimiento', title: 'Crecimiento personal', symbols: 'La llave: lo que ya tenés en la mano.', text: 'Los patrones que se repiten y cómo salir de ahí.' },
  { id: 'guia', title: 'Rumbo de vida', symbols: 'La puerta: animarte a cruzar.', text: 'Para cuando la pregunta todavía no tiene forma.' },
];

export type Arcana = { id: string; name: string; message: string; question: string };

export const arcana: Arcana[] = [
  { id: 'sol', name: 'El Sol', message: 'Claridad y energía disponible. Lo que venías empujando empieza a verse.', question: '¿Qué te animarías a mostrar hoy sin pedir permiso?' },
  { id: 'luna', name: 'La Luna', message: 'No todo está a la vista. Conviene escuchar la intuición antes de decidir.', question: '¿Qué parte de esto es un hecho y qué parte es un miedo?' },
  { id: 'estrella', name: 'La Estrella', message: 'Calma después del ruido. Hay lugar para volver a confiar, de a poco.', question: '¿Qué deseo dejaste en pausa y sigue ahí?' },
];
