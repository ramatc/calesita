import type { ContentItem } from "@/types/game";

export type Location = ContentItem & {
  name: string;
  roles: readonly string[];
};

export const RULES: readonly string[] = [
  "Todos reciben el mismo lugar y un personaje de ese lugar, menos uno: el espía, que sabe que es el espía pero no sabe dónde están.",
  "Pásense el celular. Cada uno toca Revelar, mira su carta, toca Ocultar y se lo pasa al siguiente.",
  "Arranca el reloj. Por turnos, cada uno le hace una pregunta a otro sobre el lugar. El que responde hace la siguiente pregunta, pero no se la puede devolver al que le preguntó.",
  "Si sospechan de alguien, cualquiera puede tocar Acusar. Si todos los demás están de acuerdo, se revela su carta. Cada uno puede acusar una sola vez por partida.",
  "En cualquier momento, el espía puede tocar Soy el espía y elegir el lugar de la lista. Si acierta, gana el espía.",
  "Si atrapan al espía, gana el grupo. Si acusan a un inocente o se termina el reloj sin atraparlo, gana el espía.",
];

const ENTRIES: readonly (readonly [string, readonly string[]])[] = [
  ["Asado en una quinta", ["Asador", "El que trajo hielo", "Tía que pregunta por la novia", "Nene en la pileta", "Vecino que se coló", "El que pone la música"]],
  ["Cancha de fútbol", ["Hincha de la popular", "Árbitro", "Vendedor de choripán", "Policía", "Periodista", "Jugador suplente"]],
  ["Colectivo", ["Chofer", "Estudiante dormido", "Señora con changuito", "Vendedor ambulante", "Pasajero sin SUBE", "Inspector"]],
  ["Kiosco 24 horas", ["Kiosquero", "Cliente buscando cambio", "Repartidor", "Chico comprando figuritas", "Trasnochado", "Dueño"]],
  ["Boliche", ["DJ", "Patovica", "Barman", "Cumpleañero", "Chica del guardarropa", "El que no quiere bailar"]],
  ["Casamiento", ["Novia", "Novio", "Fotógrafo", "Tío que da discurso", "Mozo", "Invitado que no conoce a nadie"]],
  ["Cumpleaños infantil", ["Animador", "Cumpleañero", "Mamá organizadora", "Chico que llora", "Papá con la cámara", "Abuela"]],
  ["Escuela", ["Maestra", "Directora", "Portero", "Alumno nuevo", "Preceptor", "Mamá de la cooperadora"]],
  ["Hospital", ["Médica de guardia", "Enfermero", "Paciente", "Familiar en la sala de espera", "Recepcionista", "Residente"]],
  ["Playa en la Costa", ["Guardavidas", "Vendedor de churros", "Turista quemado", "Nene haciendo castillos", "Señor con sombrilla", "Surfista"]],
  ["Subte", ["Conductor", "Músico", "Pasajero apurado", "Turista perdido", "Vendedor", "Empleado de boletería"]],
  ["Aeropuerto", ["Piloto", "Azafata", "Pasajero demorado", "Agente de migraciones", "Chofer de remis", "Persona en el free shop"]],
  ["Banco", ["Cajero", "Gerente", "Jubilado", "Guardia de seguridad", "Cliente en la fila", "Asesor de inversiones"]],
  ["Supermercado", ["Cajera", "Repositor", "Cliente con mil cupones", "Carnicero", "Seguridad", "Chico que pide algo"]],
  ["Gimnasio", ["Profe", "Recepcionista", "Fisicoculturista", "Socio que nunca va", "Instructora de spinning", "Nutricionista"]],
  ["Cine", ["Boletero", "Vendedor de pochoclo", "Pareja en la última fila", "Crítico", "El que habla durante la película", "Proyectorista"]],
  ["Recital", ["Cantante", "Sonidista", "Fan de primera fila", "Seguridad", "Vendedor de remeras", "El que filma todo"]],
  ["Peluquería", ["Peluquero", "Cliente", "Colorista", "Manicura", "Cliente que espera", "Aprendiz"]],
  ["Comisaría", ["Comisario", "Oficial de guardia", "Detenido", "Denunciante", "Abogado", "Periodista"]],
  ["Hotel", ["Recepcionista", "Botones", "Mucama", "Huésped de luna de miel", "Turista", "Gerente"]],
  ["Camping", ["Guardaparque", "Acampante", "Chico explorador", "Pescador", "El que se olvidó la carpa", "Dueño del camping"]],
  ["Oficina", ["Jefe", "Pasante", "Recursos humanos", "El de sistemas", "Cadete", "Empleado del mes"]],
  ["Museo", ["Guía", "Guardia", "Turista", "Artista", "Estudiante de excursión", "Restauradora"]],
  ["Restaurante", ["Chef", "Mozo", "Cliente exigente", "Bachero", "Pareja en primera cita", "Crítico gastronómico"]],
  ["Circo", ["Payaso", "Trapecista", "Domador", "Mago", "Espectador", "Vendedor de copos"]],
  ["Barco crucero", ["Capitán", "Cocinero", "Animador", "Pasajero mareado", "Marinero", "Turista jubilado"]],
  ["Estación espacial", ["Comandante", "Ingeniera", "Científico", "Astronauta nuevo", "Médica de a bordo", "Turista millonario"]],
  ["Submarino", ["Capitán", "Operador del sonar", "Cocinero", "Mecánico", "Marinero", "Oficial de radio"]],
  ["Set de televisión", ["Conductor", "Camarógrafo", "Productora", "Invitado famoso", "Maquilladora", "Público"]],
  ["Estación de servicio", ["Playero", "Camionero", "Cajera del shop", "Viajero", "Mecánico", "Ciclista"]],
];

export const LOCATIONS: readonly Location[] = ENTRIES.map(([name, roles], index) => ({
  id: `place-${index + 1}`,
  packId: "base",
  name,
  roles,
}));

export const LOCATION_IDS: readonly string[] = LOCATIONS.map((location) => location.id);

export function getLocation(id: string): Location | undefined {
  return LOCATIONS.find((location) => location.id === id);
}
