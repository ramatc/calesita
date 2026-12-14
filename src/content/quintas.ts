/**
 * Holiday house options for 6–9 Feb 2027, gathered from each listing on 14/12/2026.
 * `null` always means "not confirmed": never fill a gap with a guess.
 */

export const TRIP = {
  title: "Nuestra próxima escapada",
  dates: "6 al 9 de febrero de 2027",
  checkIn: "2027-02-06",
  checkOut: "2027-02-09",
  nights: 3,
  defaultGuests: 6,
  /** Dólar blue used to convert USD prices to pesos. */
  defaultUsdRate: 1700,
  rateNote: "Dólar blue (14/12)",
  updatedAt: "2026-12-14",
} as const;

/** Reference point for distances: Obelisco, Buenos Aires. */
export const CITY_CENTER = { lat: -34.6037, lng: -58.3816 } as const;

export type Availability = "available" | "unavailable" | "unknown";
export type Source = "Airbnb" | "Alquileres Pilar" | "Instagram";

export type Amenities = {
  pool: boolean | null;
  grill: boolean | null;
  quincho: boolean | null;
  airConditioning: boolean | null;
  wifi: boolean | null;
  pets: boolean | null;
};

export type Price =
  | { currency: "USD"; amount: number }
  | { currency: "ARS"; amount: number };

export type Quinta = {
  id: string;
  name: string;
  source: Source;
  location: string;
  /** Approximate: the town centre, not the exact address. */
  coords: { lat: number; lng: number } | null;
  url: string;
  videoUrl?: string;
  photos: readonly string[];
  description?: string;
  availability: Availability;
  /** Rent for the trip dates, cleaning excluded when it is charged apart. */
  price: Price | null;
  /** Cleaning charged apart, in pesos. Zero when the price already includes it. */
  cleaningArs: number;
  priceNote: string;
  capacityLabel: string;
  capacityMax: number | null;
  bedrooms: number | null;
  bedsLabel: string;
  beds: number | null;
  bathroomsLabel: string;
  bathrooms: number | null;
  rating: { value: number; count: number } | null;
  ratingNote?: string;
  poolLabel: string;
  amenities: Amenities;
  highlights: readonly string[];
  watchOuts: readonly string[];
  /** Last day of free cancellation (ISO date), null when unknown or not offered. */
  freeCancellationUntil: string | null;
  cancellationLabel: string;
  checkInOut: string | null;
  /** Share of the rent paid to book, 0–1. Null when unknown. */
  bookingShare: number | null;
  /** Refundable deposit in USD. Null when unknown. */
  depositUsd: number | null;
  extras: string | null;
  rules: readonly string[];
};

const AIRBNB_PHOTO = "https://a0.muscache.com/im/pictures/hosting/";
const airbnbPhotos = (listing: string, files: readonly string[]) =>
  files.map((file) => `${AIRBNB_PHOTO}Hosting-${listing}/original/${file}?im_w=960`);

const PILAR_PHOTO = "https://alquilerestemporalespilar.com.ar/images/quintas/";
const pilarPhotos = (folder: string, numbers: readonly string[]) =>
  numbers.map((number) => `${PILAR_PHOTO}${folder}/${number}.jpg`);

const PILAR_TERMS = {
  checkInOut: "Ingreso desde las 10 h · salida hasta las 20 h",
  bookingShare: 0.5,
  depositUsd: 300,
  extras: "Limpieza general $40.000. Sábanas y toallas no incluidas (alquiler opcional). Servicios opcionales: inflables, toro mecánico, menú de asado, pizzas, choperas.",
  cleaningArs: 40_000,
} as const;

const AIRBNB_TERMS = {
  bookingShare: 0,
  cleaningArs: 0,
  depositUsd: null,
  extras: "El total de Airbnb ya incluye tarifas y limpieza.",
} as const;

export const QUINTAS: readonly Quinta[] = [
  {
    id: "exaltacion",
    name: "Casa con parque amplio, pileta y quincho",
    source: "Airbnb",
    location: "Exaltación de la Cruz",
    coords: { lat: -34.29, lng: -59.1 },
    url: "https://www.airbnb.com.ar/rooms/1563287930945402430?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    photos: airbnbPhotos("1563287930945402430", [
      "ab347a29-3e06-4e67-959c-929402d19561.jpeg",
      "48224e2a-7133-4df6-b433-dcced1cb1118.jpeg",
      "3feb5c11-a0fd-41b9-8ded-42ada16f5faa.jpeg",
      "20476b3a-55fc-438c-aaf9-8f9a19103072.jpeg",
    ]),
    description:
      "Espacio amplio rodeado de verde. Parque arbolado, horno de pan, parrilla con galería techada para hasta 10 personas y WiFi para trabajar. Tres habitaciones con una cama doble y cinco individuales.",
    availability: "available",
    price: { currency: "USD", amount: 550 },
    ...AIRBNB_TERMS,
    priceNote: "USD 550 por 3 noches",
    capacityLabel: "7 huéspedes",
    capacityMax: 7,
    bedrooms: 3,
    bedsLabel: "7 camas (1 doble + 5 individuales)",
    beds: 7,
    bathroomsLabel: "2",
    bathrooms: 2,
    rating: { value: 4.92, count: 13 },
    poolLabel: "Pileta",
    amenities: { pool: true, grill: true, quincho: true, airConditioning: null, wifi: true, pets: false },
    highlights: ["Parque arbolado", "Horno de pan y parrilla con galería techada", "WiFi y zona de trabajo", "Chimenea"],
    watchOuts: ["Sin aire acondicionado listado", "Más lejos de Capital"],
    freeCancellationUntil: "2027-02-01",
    cancellationLabel: "Gratis hasta el 1 de febrero",
    checkInOut: null,
    rules: ["No se permiten mascotas"],
  },
  {
    id: "del-viso",
    name: "Casa Quinta en barrio cerrado",
    source: "Airbnb",
    location: "Del Viso (Pilar)",
    coords: { lat: -34.44, lng: -58.8 },
    url: "https://www.airbnb.com.ar/rooms/1595207107747184434?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    photos: airbnbPhotos("1595207107747184434", [
      "786e6a04-bfd6-4680-a2ff-4badabb88adf.jpeg",
      "cbda1ac7-7a00-4e51-862c-b8eb72ec5b23.jpeg",
      "81a5e8ee-8092-44a6-a3bd-b7c36b51a611.jpeg",
      "5954380e-237b-4294-b793-9e67bac69c2a.jpeg",
    ]),
    description:
      "Casa quinta en barrio privado a 35 minutos de Capital. Parque muy grande, pileta, quincho techado, parrilla y horno de barro. Tres habitaciones (una en suite, una matrimonial y otra con 3 camas más cama retráctil) y sofá cama en el living. Dos baños con ducha, vestuario exterior, aire acondicionado en todos los dormitorios, WiFi y TV. Pileta de octubre a abril.",
    availability: "available",
    price: { currency: "USD", amount: 642 },
    ...AIRBNB_TERMS,
    priceNote: "USD 642 por 3 noches",
    capacityLabel: "8 huéspedes",
    capacityMax: 8,
    bedrooms: 3,
    bedsLabel: "6 camas + cama retráctil + sofá cama",
    beds: 6,
    bathroomsLabel: "2 + vestuario exterior",
    bathrooms: 2,
    rating: { value: 4.97, count: 31 },
    ratingNote: "Superanfitrión · Favorito entre huéspedes",
    poolLabel: "Pileta de temporada",
    amenities: { pool: true, grill: true, quincho: true, airConditioning: true, wifi: true, pets: true },
    highlights: ["Barrio privado, a 35 min de Capital", "Quincho techado, parrilla y horno de barro", "Aire acondicionado en todos los cuartos", "Parque muy grande, admite mascotas"],
    watchOuts: ["La más cara de Airbnb"],
    freeCancellationUntil: "2027-01-07",
    cancellationLabel: "Gratis hasta el 7 de enero; reembolso parcial hasta el 30 de enero",
    checkInOut: null,
    rules: ["No se permiten fiestas ni eventos"],
  },
  {
    id: "los-quaras",
    name: "Los Quaras familiar",
    source: "Airbnb",
    location: "Manuel Alberti (Pilar)",
    coords: { lat: -34.44, lng: -58.76 },
    url: "https://www.airbnb.com.ar/rooms/1361832409920504338?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    photos: airbnbPhotos("1361832409920504338", [
      "eff8cfb9-1591-4768-94db-d9dbb91810f6.jpeg",
      "9184d857-7906-40aa-bc3a-9d500a80ca5a.jpeg",
      "540cec79-88b4-4f0b-805f-8866d7cef674.jpeg",
      "8e490e5d-198f-4846-8b0b-e900bc1aa6bf.jpeg",
    ]),
    availability: "available",
    price: { currency: "USD", amount: 450 },
    ...AIRBNB_TERMS,
    priceNote: "USD 450 por 3 noches (antes USD 515)",
    capacityLabel: "6 huéspedes",
    capacityMax: 6,
    bedrooms: 3,
    bedsLabel: "4 camas",
    beds: 4,
    bathroomsLabel: "1",
    bathrooms: 1,
    rating: { value: 4.8, count: 10 },
    poolLabel: "Pileta",
    amenities: { pool: true, grill: null, quincho: null, airConditioning: true, wifi: true, pets: false },
    highlights: ["Aire acondicionado", "Lavarropas y secarropas", "Chimenea a leña"],
    watchOuts: ["Un solo baño para 6", "Solo 4 camas: alguien comparte"],
    freeCancellationUntil: "2027-02-05",
    cancellationLabel: "Gratis hasta el 5 de febrero",
    checkInOut: null,
    rules: ["No se permiten mascotas"],
  },
  {
    id: "benavidez",
    name: "Casa Quinta con pileta junto al río",
    source: "Airbnb",
    location: "Benavídez (Tigre)",
    coords: { lat: -34.41, lng: -58.69 },
    url: "https://www.airbnb.com.ar/rooms/53766078?adults=6&check_in=2027-02-06&check_out=2027-02-09",
    photos: airbnbPhotos("53766078", [
      "55a10a24-3883-4841-9dd0-e36168557b36.png",
      "67fe5589-5025-4a94-87a6-a2579ff237d6.png",
      "708c6c56-cd33-481a-9910-1f15fbd68ae7.png",
      "65a43994-ebde-4ead-b1da-50d3ebb82a49.png",
    ]),
    availability: "available",
    price: { currency: "USD", amount: 604 },
    ...AIRBNB_TERMS,
    priceNote: "USD 604 por 3 noches",
    capacityLabel: "6 huéspedes",
    capacityMax: 6,
    bedrooms: 3,
    bedsLabel: "5 camas",
    beds: 5,
    bathroomsLabel: "2",
    bathrooms: 2,
    rating: { value: 4.79, count: 61 },
    poolLabel: "Pileta privada (todo el año)",
    amenities: { pool: true, grill: null, quincho: null, airConditioning: null, wifi: true, pets: true },
    highlights: ["Frente al arroyo Sarandí, con terraza", "Vista al jardín", "Admite mascotas"],
    watchOuts: ["Calificación más baja del grupo"],
    freeCancellationUntil: "2027-01-07",
    cancellationLabel: "Gratis hasta el 7 de enero; reembolso parcial hasta el 30 de enero",
    checkInOut: null,
    rules: ["Check-in sin anfitrión"],
  },
  {
    id: "alpina",
    name: "Quinta Casa Alpina",
    source: "Alquileres Pilar",
    location: "Panamericana km 47 (Pilar)",
    coords: { lat: -34.45, lng: -58.88 },
    url: "https://alquilerestemporalespilar.com.ar/casaalpina.php",
    videoUrl: "https://youtu.be/prODc1U2Ems",
    photos: pilarPhotos("casa_alpina", ["01", "02", "03", "04", "05", "07", "08", "09", "10"]),
    description:
      "A 50 m del acceso del km 47 de Panamericana, con asfalto hasta la puerta y seguridad privada 24 h. Camas para 4–9 personas, 2 baños completos (uno en la casa y otro en el jardín), living, cocina, pileta de 7 × 4 m, parrilla, asador a la estaca y quincho cubierto con ping pong, mini fútbol y aire acondicionado.",
    availability: "available",
    price: { currency: "ARS", amount: 1_900_000 },
    ...PILAR_TERMS,
    priceNote: "$1.900.000 del 6 al 9 + $40.000 de limpieza · 2 días: $1.100.000",
    capacityLabel: "4 a 9 para dormir",
    capacityMax: 9,
    bedrooms: null,
    bedsLabel: "Camas para 4–9",
    beds: null,
    bathroomsLabel: "2 (1 en la casa, 1 en el jardín)",
    bathrooms: 2,
    rating: null,
    poolLabel: "Pileta 7 × 4 m (red opcional)",
    amenities: { pool: true, grill: true, quincho: true, airConditioning: true, wifi: true, pets: null },
    highlights: ["Quincho cubierto con aire acondicionado", "Ping pong y mini fútbol", "Seguridad privada 24 h", "DirecTV y WiFi"],
    watchOuts: ["Ingreso 10 h, salida 20 h", "Seña 50% + depósito USD 300", "Sábanas y toallas no incluidas"],
    freeCancellationUntil: null,
    cancellationLabel: "Sin confirmar",
    rules: ["Reuniones de día de 4 a 30 personas"],
  },
  {
    id: "sheraton",
    name: "Quinta Sheraton",
    source: "Alquileres Pilar",
    location: "Panamericana km 49,5 (Pilar)",
    coords: { lat: -34.44, lng: -58.87 },
    url: "https://alquilerestemporalespilar.com.ar/sheraton.php",
    videoUrl: "https://youtu.be/cupKadAi5Yc",
    photos: pilarPhotos("sheraton", ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10"]),
    description:
      "Pileta de 10 × 5 m, cancha de fútbol, quincho, parrilla, asador a la estaca, horno de barro y ping pong. Tres habitaciones con camas para 12–13 personas, 2 baños completos y estacionamiento para 10–15 autos. Cocina completa con vajilla para 15–20 personas. A 100 m de la Panamericana km 49,5, del Sheraton Pilar y del Jumbo.",
    availability: "available",
    price: { currency: "ARS", amount: 2_800_000 },
    ...PILAR_TERMS,
    priceNote: "$2.800.000 del 6 al 9 + $40.000 de limpieza · 2 días: $1.500.000",
    capacityLabel: "4 a 13 para dormir",
    capacityMax: 13,
    bedrooms: 3,
    bedsLabel: "Camas para 12–13",
    beds: 12,
    bathroomsLabel: "2 completos",
    bathrooms: 2,
    rating: null,
    poolLabel: "Pileta 10 × 5 m",
    amenities: { pool: true, grill: true, quincho: true, airConditioning: null, wifi: null, pets: null },
    highlights: ["La más grande: cancha de fútbol y ping pong", "Quincho, parrilla, asador y horno de barro", "A 100 m del Sheraton, Jumbo y Village", "Estacionamiento para 10–15 autos"],
    watchOuts: ["La más cara por lejos", "Seña 50% + depósito USD 300", "Sábanas y toallas no incluidas"],
    freeCancellationUntil: null,
    cancellationLabel: "Sin confirmar",
    rules: ["Reuniones de 10 a 40 personas"],
  },
  {
    id: "loma-verde",
    name: "Barrio semicerrado Loma Verde",
    source: "Airbnb",
    location: "Loma Verde (Escobar)",
    coords: { lat: -34.33, lng: -58.85 },
    url: "https://www.airbnb.com.ar/rooms/1015071728128005119?adults=6&check_in=2027-02-07&check_out=2027-02-10",
    photos: airbnbPhotos("1015071728128005119", [
      "b39531b1-a869-4fca-99f0-0714b06e5bda.jpeg",
      "3651d866-a515-40bd-a5d0-6bb11d55e2fe.jpeg",
      "d4a02aa2-90e6-40ef-88ae-9d9541f85a37.jpeg",
      "2a8cc695-6794-452b-aad5-6655fd746eb2.jpeg",
    ]),
    availability: "unavailable",
    price: null,
    ...AIRBNB_TERMS,
    priceNote: "No disponible del 6 al 9 · USD 471 del 7 al 10",
    capacityLabel: "6 huéspedes",
    capacityMax: 6,
    bedrooms: 3,
    bedsLabel: "8 camas",
    beds: 8,
    bathroomsLabel: "2",
    bathrooms: 2,
    rating: { value: 4.93, count: 104 },
    ratingNote: "Favorito entre huéspedes",
    poolLabel: "Pileta privada + jacuzzi",
    amenities: { pool: true, grill: null, quincho: null, airConditioning: true, wifi: true, pets: true },
    highlights: ["Jacuzzi privado", "Aire acondicionado", "Admite mascotas"],
    watchOuts: ["Ocupada en nuestras fechas"],
    freeCancellationUntil: null,
    cancellationLabel: "Sin confirmar",
    checkInOut: null,
    rules: ["No se permiten fiestas ni eventos"],
  },
  {
    id: "manzanares",
    name: "Casa de diseño rodeada de verde",
    source: "Airbnb",
    location: "Manzanares (Pilar)",
    coords: { lat: -34.45, lng: -59.01 },
    url: "https://www.airbnb.com.ar/rooms/1756840248330055887?adults=6&check_in=2027-02-07&check_out=2027-02-09",
    photos: airbnbPhotos("1756840248330055887", [
      "373a3f6e-b5ca-4a26-b5f0-4d8a16e76af2.jpeg",
      "2e3501cf-713d-4666-b4b2-ba264fdf05b0.jpeg",
      "ce879638-93c4-4efb-b661-b109aa8fbd1e.jpeg",
      "501c4af5-0e87-499d-b44b-4ddb786f290e.jpeg",
    ]),
    availability: "unavailable",
    price: null,
    ...AIRBNB_TERMS,
    priceNote: "No disponible del 6 al 9 · USD 480 del 7 al 9 (2 noches)",
    capacityLabel: "6 huéspedes",
    capacityMax: 6,
    bedrooms: 3,
    bedsLabel: "4 camas",
    beds: 4,
    bathroomsLabel: "2,5",
    bathrooms: 2.5,
    rating: { value: 5, count: 6 },
    poolLabel: "Pileta compartida",
    amenities: { pool: true, grill: null, quincho: null, airConditioning: true, wifi: true, pets: false },
    highlights: ["Casa de diseño", "Aire acondicionado y chimenea"],
    watchOuts: ["Ocupada en nuestras fechas", "Pileta compartida", "Cámaras exteriores"],
    freeCancellationUntil: null,
    cancellationLabel: "Gratis hasta el 24 de enero (para el 7 al 9)",
    checkInOut: "Check-in de 15 a 16 h · check-out de 10 a 11 h",
    rules: ["No se permiten mascotas"],
  },
  {
    id: "finca-paraiso",
    name: "Finca Tu Lugar en el Paraíso",
    source: "Instagram",
    location: "Sin confirmar",
    coords: null,
    url: "https://www.instagram.com/fincatulugarenelparaiso/",
    photos: [],
    availability: "unknown",
    price: null,
    cleaningArs: 0,
    priceNote: "Consultar por mensaje",
    capacityLabel: "Sin confirmar",
    capacityMax: null,
    bedrooms: null,
    bedsLabel: "Sin confirmar",
    beds: null,
    bathroomsLabel: "Sin confirmar",
    bathrooms: null,
    rating: null,
    poolLabel: "Sin confirmar",
    amenities: { pool: null, grill: null, quincho: null, airConditioning: null, wifi: null, pets: null },
    highlights: ["Pileta y asado en los reels"],
    watchOuts: ["Los reels no publican precio ni capacidad"],
    freeCancellationUntil: null,
    cancellationLabel: "Sin confirmar",
    checkInOut: null,
    bookingShare: null,
    depositUsd: null,
    extras: null,
    rules: [],
  },
];

export function getQuinta(id: string): Quinta | undefined {
  return QUINTAS.find((quinta) => quinta.id === id);
}
