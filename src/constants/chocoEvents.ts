import { CHOCO_SLIDER_IMAGES, SLIDER_FALLBACK_URI } from '@/constants/sliderImages';

export type EventTiming = 'upcoming' | 'ongoing' | 'past';

export interface ChocoEventCatalogItem {
  id: string;
  title: string;
  category: string;
  location: string;
  latitude: number;
  longitude: number;
  month: number;
  day: number;
  durationDays?: number;
  wikipediaSearch: string;
  fallbackImage: string;
}

/** Festivales y eventos recurrentes del Chocó */
export const CHOCO_EVENT_CATALOG: ChocoEventCatalogItem[] = [
  {
    id: 'festival-marimba',
    title: 'Festival de Marimba y Tradiciones',
    category: 'Cultura',
    location: 'Plaza Cívica, Quibdó',
    latitude: 5.6928,
    longitude: -76.6605,
    month: 8,
    day: 15,
    durationDays: 5,
    wikipediaSearch: 'Festival de Marimba Quibdó Chocó',
    fallbackImage: CHOCO_SLIDER_IMAGES.culture,
  },
  {
    id: 'fiestas-san-pacho',
    title: 'Fiestas de San Pacho',
    category: 'Patrimonio',
    location: 'Centro histórico, Quibdó',
    latitude: 5.6925,
    longitude: -76.6615,
    month: 9,
    day: 20,
    durationDays: 40,
    wikipediaSearch: 'Fiestas de San Pacho Quibdó',
    fallbackImage: CHOCO_SLIDER_IMAGES.culture,
  },
  {
    id: 'festival-pacifico',
    title: 'Festival del Pacífico',
    category: 'Cultura',
    location: 'Malecón, Quibdó',
    latitude: 5.6938,
    longitude: -76.6592,
    month: 7,
    day: 10,
    durationDays: 4,
    wikipediaSearch: 'Festival del Pacífico Chocó Colombia',
    fallbackImage: CHOCO_SLIDER_IMAGES.pacific,
  },
  {
    id: 'carnaval-rio-quito',
    title: 'Carnaval de Río Quito',
    category: 'Tradición',
    location: 'Río Quito, Chocó',
    latitude: 5.68,
    longitude: -76.72,
    month: 2,
    day: 28,
    durationDays: 3,
    wikipediaSearch: 'Carnaval Río Quito Chocó',
    fallbackImage: CHOCO_SLIDER_IMAGES.culture,
  },
  {
    id: 'semana-choco',
    title: 'Semana del Chocó',
    category: 'Institucional',
    location: 'Quibdó, Chocó',
    latitude: 5.6944,
    longitude: -76.6581,
    month: 5,
    day: 15,
    durationDays: 7,
    wikipediaSearch: 'Departamento del Chocó Colombia cultura',
    fallbackImage: CHOCO_SLIDER_IMAGES.city,
  },
  {
    id: 'festival-pedagogico',
    title: 'Festival Pedagógico y Cultural del Pacífico',
    category: 'Educación',
    location: 'Quibdó, Chocó',
    latitude: 5.695,
    longitude: -76.657,
    month: 10,
    day: 5,
    durationDays: 3,
    wikipediaSearch: 'Festival Pedagógico Pacífico colombiano',
    fallbackImage: CHOCO_SLIDER_IMAGES.culture,
  },
  {
    id: 'mercado-campesino',
    title: 'Mercado Campesino del Pacífico',
    category: 'Gastronomía',
    location: 'Mercado Municipal, Quibdó',
    latitude: 5.6935,
    longitude: -76.6598,
    month: 6,
    day: 1,
    durationDays: 2,
    wikipediaSearch: 'Mercado campesino Quibdó Chocó',
    fallbackImage: CHOCO_SLIDER_IMAGES.market,
  },
  {
    id: 'observacion-ballenas',
    title: 'Temporada de avistamiento de ballenas',
    category: 'Ecoturismo',
    location: 'Nuquí y Bahía Solano',
    latitude: 5.712,
    longitude: -77.271,
    month: 6,
    day: 15,
    durationDays: 90,
    wikipediaSearch: 'Avistamiento ballenas Nuquí Chocó',
    fallbackImage: CHOCO_SLIDER_IMAGES.whales,
  },
];

export const CHOCO_EVENT_WIKI_SEARCHES = [
  'Eventos Quibdó Chocó 2026',
  'Festival Marimba Chocó 2026',
  'Fiestas San Pacho 2025',
  'Festival del Pacífico Quibdó',
  'Cultura afrocolombiana Chocó eventos',
  'Turismo Chocó Colombia festivales',
];

export { SLIDER_FALLBACK_URI };
