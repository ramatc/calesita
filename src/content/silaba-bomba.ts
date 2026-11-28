import type { ContentItem } from "@/types/game";

export const POSITIONS = ["start", "middle", "end"] as const;
export type Position = (typeof POSITIONS)[number];

export type Syllable = ContentItem & {
  text: string;
  position: Position;
};

export const RULES: readonly string[] = [
  "Siéntense en ronda. Elijan con cuántas vidas arranca cada uno y qué tan difícil quieren jugar.",
  "Toquen Encender. Aparece una sílaba y dónde tiene que ir: al principio, en el medio o al final de la palabra.",
  "El que tiene el celular dice una palabra que cumpla la consigna y se lo pasa al de al lado. El grupo decide en voz alta si vale.",
  "Nadie puede repetir una palabra que ya se dijo en la ronda.",
  "La bomba explota cuando quiere: puede durar 20 segundos o un minuto y medio, y nadie sabe cuándo. El que la tiene en la mano cuando explota pierde una vida.",
  "Cada explosión trae una sílaba nueva. Gana el último con vidas.",
];

const TEXTS: Record<Position, readonly string[]> = {
  start: ["ca", "co", "ma", "pa", "pe", "po", "sa", "ta", "to", "me", "mo", "la", "lo", "ba", "bo", "de", "di", "fa", "ga", "ra", "re", "ro", "se", "si", "so", "ve", "vi", "es", "en", "con", "car", "mar", "por", "tra", "pla", "gra", "bra", "cre", "pre", "fri", "tri", "cla", "flo", "pin", "can", "man", "mon", "sal", "tor", "ven"],
  middle: ["ri", "ta", "ma", "ca", "ra", "lo", "te", "ni", "ci", "do", "na", "li", "mi", "pa", "ga", "ce", "di", "me", "le", "ti", "tar", "mar", "par", "can", "ver", "ten", "ran", "lle", "rra", "cho"],
  end: ["ta", "to", "na", "no", "ra", "ro", "la", "lo", "ma", "mo", "do", "da", "sa", "so", "te", "ca", "co", "ción", "dad", "dor", "ero", "era", "ito", "ita", "ado", "ada", "oso", "osa", "ar", "er", "ir", "al", "ón", "ía", "ina", "ante", "mente", "ista", "ura", "illo"],
};

export const SYLLABLES: readonly Syllable[] = POSITIONS.flatMap((position) =>
  TEXTS[position].map((text) => ({ id: `${position}-${text}`, packId: "base", text, position })),
);

export function getSyllableIds(position: Position): string[] {
  return SYLLABLES.filter((syllable) => syllable.position === position).map((syllable) => syllable.id);
}

export function getSyllable(id: string): Syllable | undefined {
  return SYLLABLES.find((syllable) => syllable.id === id);
}
