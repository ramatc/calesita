/** Holiday house options for 6–9 Feb 2027, gathered from each listing on 14/12/2026. */

export const TRIP = {
  dates: "6 al 9 de febrero de 2027",
  guests: 6,
  /** Dólar blue used to convert USD prices to pesos. */
  usdRate: 1700,
  rateNote: "Dólar blue $1.700 (14/12)",
} as const;

export type Availability = "available" | "unavailable" | "unknown";

export type Quinta = {
  id: string;
  name: string;
  source: "Airbnb" | "Alquileres Pilar" | "Instagram";
  location: string;
  url: string;
  videoUrl?: string;
  availability: Availability;
  /** Total for the trip dates, in pesos. Null when unknown. */
  totalArs: number | null;
  priceLabel: string;
  capacity: string;
  bedrooms: number | null;
  beds: string;
  bathrooms: string;
  rating?: string;
  pool: string;
  highlights: readonly string[];
  watchOuts: readonly string[];
  cancellation?: string;
  badge?: string;
};

const usd = (amount: number) => amount * TRIP.usdRate;

export const QUINTAS: readonly Quinta[] = [
  {
    id: "exaltacion",
    name: "Casa con parque amplio, pileta y quincho",
    source: "Airbnb",
    location: "Exaltación de la Cruz",
    url: "https://www.airbnb.com.ar/rooms/1563287930945402430?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    availability: "available",
    totalArs: usd(550),
    priceLabel: "USD 550 por 3 noches",
    capacity: "7 huéspedes",
    bedrooms: 3,
    beds: "7 camas (1 doble + 5 individuales)",
    bathrooms: "2",
    rating: "4,92 (13 reseñas)",
    pool: "Pileta",
    highlights: ["Parque arbolado", "Horno de pan y parrilla con galería techada", "WiFi y zona de trabajo", "Chimenea"],
    watchOuts: ["Sin aire acondicionado listado", "Más lejos de Capital"],
    cancellation: "Gratis hasta el 1 de febrero",
    badge: "Mejor equilibrio",
  },
  {
    id: "del-viso",
    name: "Casa Quinta en barrio cerrado",
    source: "Airbnb",
    location: "Del Viso (Pilar)",
    url: "https://www.airbnb.com.ar/rooms/1595207107747184434?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    availability: "available",
    totalArs: usd(642),
    priceLabel: "USD 642 por 3 noches",
    capacity: "8 huéspedes",
    bedrooms: 3,
    beds: "6 camas + cama retráctil + sofá cama",
    bathrooms: "2 + vestuario exterior",
    rating: "4,97 (31 reseñas) · Superanfitrión",
    pool: "Pileta de temporada",
    highlights: ["Barrio privado, a 35 min de Capital", "Quincho techado, parrilla y horno de barro", "Aire acondicionado en todos los cuartos", "Parque muy grande, admite mascotas"],
    watchOuts: ["La más cara de Airbnb"],
    cancellation: "Gratis hasta el 7 de enero",
    badge: "Mejor calificada",
  },
  {
    id: "los-quaras",
    name: "Los Quaras familiar",
    source: "Airbnb",
    location: "Manuel Alberti (Pilar)",
    url: "https://www.airbnb.com.ar/rooms/1361832409920504338?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    availability: "available",
    totalArs: usd(450),
    priceLabel: "USD 450 por 3 noches (antes USD 515)",
    capacity: "6 huéspedes",
    bedrooms: 3,
    beds: "4 camas",
    bathrooms: "1",
    rating: "4,8 (10 reseñas)",
    pool: "Pileta",
    highlights: ["Aire acondicionado", "Lavarropas y secarropas", "Chimenea a leña"],
    watchOuts: ["Un solo baño para 6", "Solo 4 camas: alguien comparte"],
    cancellation: "Gratis hasta el 5 de febrero",
    badge: "Más barata",
  },
  {
    id: "benavidez",
    name: "Casa Quinta con pileta junto al río",
    source: "Airbnb",
    location: "Benavídez (Tigre)",
    url: "https://www.airbnb.com.ar/rooms/53766078?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    availability: "available",
    totalArs: usd(604),
    priceLabel: "USD 604 por 3 noches",
    capacity: "6 huéspedes",
    bedrooms: 3,
    beds: "5 camas",
    bathrooms: "2",
    rating: "4,79 (61 reseñas)",
    pool: "Pileta privada",
    highlights: ["Frente al arroyo Sarandí, con terraza", "Vista al jardín", "Admite mascotas"],
    watchOuts: ["Calificación más baja del grupo"],
    cancellation: "Gratis hasta el 7 de enero",
  },
  {
    id: "alpina",
    name: "Quinta Casa Alpina",
    source: "Alquileres Pilar",
    location: "Panamericana km 47 (Pilar)",
    url: "https://alquilerestemporalespilar.com.ar/casaalpina.php",
    videoUrl: "https://youtu.be/prODc1U2Ems",
    availability: "available",
    totalArs: 1_900_000 + 40_000,
    priceLabel: "$1.900.000 (6 al 9) + $40.000 limpieza · 2 días: $1.100.000",
    capacity: "4 a 9 para dormir",
    bedrooms: null,
    beds: "Camas para 4–9",
    bathrooms: "2 (1 en la casa, 1 en el jardín)",
    pool: "Pileta 7 × 4 m (red opcional)",
    highlights: ["Quincho cubierto con aire acondicionado", "Ping pong y mini fútbol", "Seguridad privada 24 h", "DirecTV y WiFi"],
    watchOuts: ["Ingreso 10 h, salida 20 h", "Seña 50% + depósito USD 300", "Sábanas y toallas no incluidas"],
  },
  {
    id: "sheraton",
    name: "Quinta Sheraton",
    source: "Alquileres Pilar",
    location: "Panamericana km 49,5 (Pilar)",
    url: "https://alquilerestemporalespilar.com.ar/sheraton.php",
    videoUrl: "https://youtu.be/cupKadAi5Yc",
    availability: "available",
    totalArs: 2_800_000 + 40_000,
    priceLabel: "$2.800.000 (6 al 9) + $40.000 limpieza · 2 días: $1.500.000",
    capacity: "4 a 13 para dormir",
    bedrooms: 3,
    beds: "Camas para 12–13",
    bathrooms: "2 completos",
    pool: "Pileta 10 × 5 m",
    highlights: ["La más grande: cancha de fútbol y ping pong", "Quincho, parrilla, asador y horno de barro", "A 100 m del Sheraton, Jumbo y Village", "Estacionamiento para 10–15 autos"],
    watchOuts: ["La más cara por lejos", "Seña 50% + depósito USD 300", "Sábanas y toallas no incluidas"],
  },
  {
    id: "loma-verde",
    name: "Barrio semicerrado Loma Verde",
    source: "Airbnb",
    location: "Loma Verde (Escobar)",
    url: "https://www.airbnb.com.ar/rooms/1015071728128005119?adults=6&check_in=2027-02-07&check_out=2027-02-10",
    availability: "unavailable",
    totalArs: null,
    priceLabel: "No disponible 6 al 9 · USD 471 del 7 al 10",
    capacity: "6 huéspedes",
    bedrooms: 3,
    beds: "8 camas",
    bathrooms: "2",
    rating: "4,93 (104 reseñas) · Favorito",
    pool: "Pileta privada + jacuzzi",
    highlights: ["Jacuzzi privado", "Aire acondicionado", "Admite mascotas"],
    watchOuts: ["Ocupada en nuestras fechas"],
  },
  {
    id: "manzanares",
    name: "Casa de diseño rodeada de verde",
    source: "Airbnb",
    location: "Manzanares (Pilar)",
    url: "https://www.airbnb.com.ar/rooms/1756840248330055887?adults=6&check_in=2027-02-07&check_out=2027-02-09",
    availability: "unavailable",
    totalArs: null,
    priceLabel: "No disponible 6 al 9 · USD 480 del 7 al 9 (2 noches)",
    capacity: "6 huéspedes",
    bedrooms: 3,
    beds: "4 camas",
    bathrooms: "2,5",
    rating: "5,0 (6 reseñas)",
    pool: "Pileta compartida",
    highlights: ["Casa de diseño", "Aire acondicionado y chimenea"],
    watchOuts: ["Ocupada en nuestras fechas", "Pileta compartida", "Cámaras exteriores"],
  },
  {
    id: "finca-paraiso",
    name: "Finca Tu Lugar en el Paraíso",
    source: "Instagram",
    location: "Sin datos",
    url: "https://www.instagram.com/fincatulugarenelparaiso/",
    availability: "unknown",
    totalArs: null,
    priceLabel: "Consultar por mensaje",
    capacity: "Sin datos",
    bedrooms: null,
    beds: "Sin datos",
    bathrooms: "Sin datos",
    pool: "Pileta (según los reels)",
    highlights: ["Parrilla y campo, según los reels"],
    watchOuts: ["Los reels no publican precio ni capacidad"],
  },
];

export function perPerson(total: number): number {
  return Math.round(total / TRIP.guests);
}
