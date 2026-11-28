import type { ContentItem } from "@/types/game";

export type Spectrum = ContentItem & {
  left: string;
  right: string;
};

export const RULES: readonly string[] = [
  "Se arman dos equipos. En cada turno, uno del equipo hace de psíquico.",
  "Sale un espectro con dos extremos, por ejemplo Frío y Caliente. Solo el psíquico mira la pantalla y ve dónde cayó el objetivo escondido.",
  "El psíquico toca Ocultar y da una pista en voz alta: una palabra o una frase que, para él, va en ese punto del espectro. Después no puede hablar ni hacer caras.",
  "Su equipo debate y mueve el dial adonde cree que está el objetivo.",
  "El equipo rival puede apostar si el objetivo está más a la izquierda o más a la derecha del dial.",
  "Toquen Revelar. Cuanto más cerca del centro del objetivo, más puntos. Gana el primer equipo en llegar a los puntos elegidos.",
];

const ENDS: readonly (readonly [string, string])[] = [
  ["Frío", "Caliente"],
  ["Barato", "Caro"],
  ["Aburrido", "Divertido"],
  ["Sobrevalorado", "Subestimado"],
  ["Inútil", "Útil"],
  ["Feo", "Lindo"],
  ["Mala película", "Buena película"],
  ["Comida de invierno", "Comida de verano"],
  ["Cosa de chicos", "Cosa de grandes"],
  ["Fácil de dibujar", "Difícil de dibujar"],
  ["Huele mal", "Huele bien"],
  ["Peligroso", "Seguro"],
  ["Ruidoso", "Silencioso"],
  ["Pasado de moda", "De moda"],
  ["Mal regalo", "Buen regalo"],
  ["Muy argentino", "Nada argentino"],
  ["Salado", "Dulce"],
  ["Blando", "Duro"],
  ["Lento", "Rápido"],
  ["Chico", "Grande"],
  ["Liviano", "Pesado"],
  ["Ordinario", "Elegante"],
  ["Normal", "Raro"],
  ["Talento", "Suerte"],
  ["Plan de viernes", "Plan de domingo"],
  ["Mal tema para una primera cita", "Buen tema para una primera cita"],
  ["Se rompe enseguida", "Dura para siempre"],
  ["Héroe", "Villano"],
  ["Mala costumbre", "Buena costumbre"],
  ["Para el día", "Para la noche"],
  ["Débil", "Poderoso"],
  ["Fácil de aprender", "Difícil de aprender"],
  ["Mala excusa para faltar", "Buena excusa para faltar"],
  ["Ciudad", "Campo"],
  ["Familiar", "Exótico"],
  ["Tranqui", "Estresante"],
  ["Nunca lo comería", "Lo como todos los días"],
  ["Clásico", "Moderno"],
  ["Mala canción para el karaoke", "Buena canción para el karaoke"],
  ["Inofensivo", "Letal"],
  ["Popular", "De nicho"],
  ["Mascota mala", "Mascota ideal"],
  ["Ficción", "Realidad"],
  ["Se dice en un velorio", "Se dice en un cumpleaños"],
  ["Overrated en Argentina", "Underrated en Argentina"],
  ["Deporte fácil", "Deporte difícil"],
  ["Trabajo aburrido", "Trabajo soñado"],
  ["Superpoder inútil", "Superpoder increíble"],
  ["Mal nombre para un perro", "Buen nombre para un perro"],
  ["Lo hace cualquiera", "Lo hacen pocos"],
  ["Sano", "No sano"],
  ["Romántico", "Nada romántico"],
  ["Mala idea a las 3 de la mañana", "Buena idea a las 3 de la mañana"],
  ["Cosa de abuelos", "Cosa de adolescentes"],
  ["Tierno", "Aterrador"],
  ["Se usa poco", "Se usa todo el tiempo"],
  ["Mal invento", "Gran invento"],
  ["Picante", "Suave"],
  ["Ilegal", "Legal"],
  ["Mala serie", "Serie que hay que ver"],
];

export const SPECTRUMS: readonly Spectrum[] = ENDS.map(([left, right], index) => ({
  id: `spectrum-${index + 1}`,
  packId: "base",
  left,
  right,
}));

export const SPECTRUM_IDS: readonly string[] = SPECTRUMS.map((spectrum) => spectrum.id);

export function getSpectrum(id: string): Spectrum | undefined {
  return SPECTRUMS.find((spectrum) => spectrum.id === id);
}
