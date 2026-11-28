import type { ContentItem } from "@/types/game";

export type SurveyAnswer = {
  text: string;
  points: number;
};

export type SurveyQuestion = ContentItem & {
  text: string;
  /** Most voted first. Together they add up to 100 or less. */
  answers: readonly SurveyAnswer[];
};

export const RULES: readonly string[] = [
  "Se arman dos equipos y se elige un conductor, que agarra el celular y no juega.",
  "Cara a cara: pasa uno de cada equipo, el conductor lee la pregunta y el primero que golpea la mesa responde. Si el otro dice una respuesta más votada, gana él. El equipo ganador elige si juega la pregunta o se la pasa al rival.",
  "El equipo que juega va respondiendo por turnos. Cada respuesta que está en el tablero se da vuelta y suma sus puntos. Si la respuesta no está, es un error.",
  "Con tres errores, el equipo rival tiene una sola oportunidad de robar: se ponen de acuerdo y dan una respuesta. Si está en el tablero, se llevan todos los puntos de la pregunta. Si no está, se los lleva el equipo que venía jugando.",
  "Las primeras preguntas valen simple, las del medio valen doble y la última vale triple.",
  "Gana el equipo con más puntos. En la ronda final, dos del equipo ganador responden 5 preguntas rápidas y tienen que sumar 200 puntos entre los dos.",
];

/**
 * SAMPLE PERCENTAGES, made up for testing. Replace them with real survey
 * results before this game is published.
 */
const QUESTIONS: readonly (readonly [string, readonly (readonly [string, number])[]])[] = [
  [
    "Algo que se lleva a la playa",
    [
      ["Protector solar", 30],
      ["Sombrilla", 22],
      ["Mate", 16],
      ["Toalla", 14],
      ["Reposera", 8],
      ["Pelota", 5],
    ],
  ],
  [
    "Algo que no puede faltar en un asado",
    [
      ["Chorizo", 34],
      ["Vino", 20],
      ["Ensalada", 14],
      ["Pan", 12],
      ["Chimichurri", 10],
      ["Fernet", 6],
    ],
  ],
  [
    "Una excusa para llegar tarde",
    [
      ["El tránsito", 38],
      ["Me quedé dormido", 24],
      ["El colectivo no pasaba", 16],
      ["Se me hizo tarde en el trabajo", 9],
      ["No encontraba las llaves", 7],
    ],
  ],
  [
    "Algo que hacés el domingo a la tarde",
    [
      ["Dormir la siesta", 32],
      ["Ver fútbol", 22],
      ["Tomar mates", 18],
      ["Ver series", 13],
      ["Visitar a la familia", 9],
    ],
  ],
  [
    "Un animal que da miedo",
    [
      ["Araña", 36],
      ["Víbora", 28],
      ["Tiburón", 14],
      ["Cucaracha", 10],
      ["León", 6],
    ],
  ],
  [
    "Algo que se pierde seguido",
    [
      ["Las llaves", 40],
      ["El celular", 18],
      ["El control remoto", 16],
      ["Los anteojos", 10],
      ["Una media", 8],
    ],
  ],
  [
    "Un gusto de helado",
    [
      ["Dulce de leche", 38],
      ["Chocolate", 26],
      ["Frutilla", 12],
      ["Limón", 9],
      ["Sambayón", 6],
      ["Menta granizada", 5],
    ],
  ],
  [
    "Algo que hacés apenas te levantás",
    [
      ["Mirar el celular", 34],
      ["Ir al baño", 24],
      ["Tomar café o mate", 20],
      ["Lavarse la cara", 10],
      ["Apagar la alarma", 8],
    ],
  ],
  [
    "Algo que tiene una cocina",
    [
      ["Heladera", 30],
      ["Horno", 24],
      ["Pava", 16],
      ["Microondas", 14],
      ["Mesada", 8],
      ["Bacha", 4],
    ],
  ],
  [
    "Un regalo típico para el Día del Padre",
    [
      ["Ropa", 30],
      ["Perfume", 22],
      ["Una bebida", 18],
      ["Herramientas", 12],
      ["Un asado", 10],
    ],
  ],
  [
    "Algo que te pone de mal humor",
    [
      ["Tener hambre", 28],
      ["Dormir poco", 24],
      ["El calor", 16],
      ["El tránsito", 14],
      ["Que me despierten", 10],
    ],
  ],
  [
    "Una profesión que necesita uniforme",
    [
      ["Policía", 32],
      ["Médico", 24],
      ["Bombero", 18],
      ["Enfermero", 12],
      ["Piloto", 8],
    ],
  ],
  [
    "Algo que se hace en un cumpleaños",
    [
      ["Soplar las velas", 40],
      ["Cantar el feliz cumpleaños", 26],
      ["Comer torta", 16],
      ["Abrir regalos", 10],
      ["Bailar", 6],
    ],
  ],
  [
    "Algo que se compra en un kiosco",
    [
      ["Golosinas", 34],
      ["Cigarrillos", 22],
      ["Gaseosa", 16],
      ["Alfajor", 14],
      ["Carga de SUBE", 8],
    ],
  ],
  [
    "Un lugar donde hay que hacer fila",
    [
      ["El banco", 34],
      ["El supermercado", 26],
      ["La parada del colectivo", 16],
      ["El médico", 12],
      ["El boliche", 8],
    ],
  ],
  [
    "Algo que se usa cuando llueve",
    [
      ["Paraguas", 52],
      ["Botas de lluvia", 18],
      ["Piloto", 16],
      ["Campera", 8],
    ],
  ],
  [
    "Una razón para no ir a trabajar",
    [
      ["Estar enfermo", 44],
      ["Un trámite", 16],
      ["Paro de transporte", 14],
      ["Un hijo enfermo", 12],
      ["Resaca", 8],
    ],
  ],
  [
    "Algo que se dice en una primera cita",
    [
      ["¿A qué te dedicás?", 32],
      ["¿De dónde sos?", 22],
      ["¿Tenés hermanos?", 14],
      ["¿Qué te gusta hacer?", 14],
      ["¡Qué lindo lugar!", 8],
    ],
  ],
  [
    "Algo que hay en una plaza",
    [
      ["Hamacas", 30],
      ["Bancos", 24],
      ["Tobogán", 18],
      ["Árboles", 14],
      ["Perros", 8],
    ],
  ],
  [
    "Algo que se festeja",
    [
      ["Cumpleaños", 34],
      ["Año Nuevo", 22],
      ["Navidad", 18],
      ["Casamiento", 12],
      ["Un gol", 8],
    ],
  ],
  [
    "Algo que llevás siempre encima",
    [
      ["Celular", 42],
      ["Llaves", 24],
      ["Billetera", 18],
      ["SUBE", 8],
      ["Auriculares", 4],
    ],
  ],
  [
    "Algo que hace ruido de noche",
    [
      ["Los perros", 30],
      ["Un vecino", 22],
      ["La heladera", 14],
      ["Un mosquito", 14],
      ["Alguien roncando", 12],
    ],
  ],
  [
    "Una comida que se come con la mano",
    [
      ["Pizza", 32],
      ["Empanada", 28],
      ["Hamburguesa", 18],
      ["Choripán", 12],
      ["Sándwich", 6],
    ],
  ],
  [
    "Algo que hacen los abuelos",
    [
      ["Cocinar", 28],
      ["Contar historias", 24],
      ["Dormir la siesta", 18],
      ["Dar plata a escondidas", 14],
      ["Mirar el noticiero", 10],
    ],
  ],
  [
    "Algo que hacés en vacaciones",
    [
      ["Ir a la playa", 34],
      ["Dormir", 22],
      ["Viajar", 18],
      ["Comer", 12],
      ["Leer", 8],
    ],
  ],
];

export const SURVEY_QUESTIONS: readonly SurveyQuestion[] = QUESTIONS.map(([text, answers], index) => ({
  id: `survey-${index + 1}`,
  packId: "base",
  text,
  answers: answers.map(([answer, points]) => ({ text: answer, points })),
}));

export const SURVEY_IDS: readonly string[] = SURVEY_QUESTIONS.map((question) => question.id);

export function getSurveyQuestion(id: string): SurveyQuestion | undefined {
  return SURVEY_QUESTIONS.find((question) => question.id === id);
}
