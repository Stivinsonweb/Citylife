import { CHOCO_SLIDER_IMAGES } from '@/constants/sliderImages';
import { ChocoEventCatalogItem } from '@/constants/chocoEvents';
import { ChocoImageCategory } from '@/types/chocoImages';

export type RegionId = 'choco' | 'bogota' | 'medellin' | 'cartagena' | 'cali' | 'colombia';

export interface RegionBBox {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface RegionProfile {
  id: RegionId;
  label: string;
  city: string;
  department: string;
  latitude: number;
  longitude: number;
  bbox: RegionBBox;
  timezone: string;
  images: {
    tourism: string[];
    commerce: string[];
    events: string[];
    general: string[];
    categories: {
      seguridad: string;
      movilidad: string;
      turismo: string;
      marketplace: string;
      eventos: string;
      gobierno: string;
    };
  };
  wikiSearches: Record<ChocoImageCategory, string[]>;
  eventCatalog: Omit<ChocoEventCatalogItem, 'fallbackImage'>[];
  eventImageById: Record<string, string>;
}

const IMG = {
  security: 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=800&q=80&auto=format',
  mobility: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=800&q=80&auto=format',
  gov: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&q=80&auto=format',
  andes: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80&auto=format',
  city: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=800&q=80&auto=format',
  caribbean: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&q=80&auto=format',
  coffee: 'https://images.unsplash.com/photo-1442512595331-e89e73853f31?w=800&q=80&auto=format',
};

export const REGION_PROFILES: Record<RegionId, RegionProfile> = {
  choco: {
    id: 'choco',
    label: 'Chocó · Pacífico',
    city: 'Quibdó',
    department: 'Chocó',
    latitude: 5.6944,
    longitude: -76.6581,
    bbox: { south: 3.5, west: -78.5, north: 8.8, east: -76.0 },
    timezone: 'America/Bogota',
    images: {
      tourism: [CHOCO_SLIDER_IMAGES.beach, CHOCO_SLIDER_IMAGES.whales, CHOCO_SLIDER_IMAGES.pacific, CHOCO_SLIDER_IMAGES.river],
      commerce: [CHOCO_SLIDER_IMAGES.market, CHOCO_SLIDER_IMAGES.culture, CHOCO_SLIDER_IMAGES.city],
      events: [CHOCO_SLIDER_IMAGES.culture, CHOCO_SLIDER_IMAGES.pacific, CHOCO_SLIDER_IMAGES.market],
      general: [CHOCO_SLIDER_IMAGES.pacific, CHOCO_SLIDER_IMAGES.river],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: CHOCO_SLIDER_IMAGES.whales,
        marketplace: CHOCO_SLIDER_IMAGES.market,
        eventos: CHOCO_SLIDER_IMAGES.culture,
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Nuquí Chocó Colombia', 'Capurganá playa Colombia', 'Turismo Pacífico colombiano'],
      commerce: ['Mercado Quibdó Chocó', 'Artesanías Pacífico colombiano', 'Gastronomía Chocó'],
      choco: ['Quibdó Chocó Colombia', 'Río Atrato Colombia', 'Selva Pacífico colombiano'],
      posts: ['Cultura afrocolombiana Chocó', 'Festival Pacífico Quibdó', 'Comunidad Chocó'],
    },
    eventCatalog: [
      { id: 'festival-marimba', title: 'Festival de Marimba y Tradiciones', category: 'Cultura', location: 'Plaza Cívica, Quibdó', latitude: 5.6928, longitude: -76.6605, month: 8, day: 15, durationDays: 5, wikipediaSearch: 'Festival de Marimba Quibdó' },
      { id: 'fiestas-san-pacho', title: 'Fiestas de San Pacho', category: 'Patrimonio', location: 'Centro, Quibdó', latitude: 5.6925, longitude: -76.6615, month: 9, day: 20, durationDays: 40, wikipediaSearch: 'Fiestas de San Pacho' },
      { id: 'festival-pacifico', title: 'Festival del Pacífico', category: 'Cultura', location: 'Malecón, Quibdó', latitude: 5.6938, longitude: -76.6592, month: 7, day: 10, durationDays: 4, wikipediaSearch: 'Festival del Pacífico Chocó' },
      { id: 'ballenas-nuqui', title: 'Avistamiento de ballenas', category: 'Ecoturismo', location: 'Nuquí', latitude: 5.712, longitude: -77.271, month: 6, day: 15, durationDays: 90, wikipediaSearch: 'Ballenas Nuquí Colombia' },
    ],
    eventImageById: {
      'festival-marimba': CHOCO_SLIDER_IMAGES.culture,
      'fiestas-san-pacho': CHOCO_SLIDER_IMAGES.culture,
      'festival-pacifico': CHOCO_SLIDER_IMAGES.pacific,
      'ballenas-nuqui': CHOCO_SLIDER_IMAGES.whales,
    },
  },
  bogota: {
    id: 'bogota',
    label: 'Bogotá · Andes',
    city: 'Bogotá',
    department: 'Cundinamarca',
    latitude: 4.711,
    longitude: -74.0721,
    bbox: { south: 4.4, west: -74.3, north: 4.9, east: -73.9 },
    timezone: 'America/Bogota',
    images: {
      tourism: [IMG.andes, IMG.city, 'https://images.unsplash.com/photo-1569098644584-64d4b47fd634?w=800&q=80&auto=format'],
      commerce: [IMG.city, 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format'],
      events: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format', IMG.city],
      general: [IMG.andes, IMG.city],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: IMG.andes,
        marketplace: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format',
        eventos: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Monserrate Bogotá', 'La Candelaria Bogotá turismo', 'Bogotá Colombia turismo'],
      commerce: ['Mercado Bogotá Colombia', 'Restaurantes Bogotá', 'Comercio Bogotá'],
      choco: ['Bogotá ciudad Colombia', 'Plaza Bolívar Bogotá'],
      posts: ['Eventos Bogotá cultura', 'Festival Bogotá'],
    },
    eventCatalog: [
      { id: 'festival-iberoamericano', title: 'Festival Iberoamericano de Teatro', category: 'Cultura', location: 'Bogotá', latitude: 4.6486, longitude: -74.0968, month: 4, day: 1, durationDays: 15, wikipediaSearch: 'Festival Iberoamericano de Teatro Bogotá' },
      { id: 'rock-al-parque', title: 'Rock al Parque', category: 'Música', location: 'Parque Simón Bolívar', latitude: 4.658, longitude: -74.093, month: 7, day: 1, durationDays: 3, wikipediaSearch: 'Rock al Parque Bogotá' },
    ],
    eventImageById: {
      'festival-iberoamericano': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
      'rock-al-parque': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
    },
  },
  medellin: {
    id: 'medellin',
    label: 'Medellín · Antioquia',
    city: 'Medellín',
    department: 'Antioquia',
    latitude: 6.2442,
    longitude: -75.5812,
    bbox: { south: 6.0, west: -75.8, north: 6.5, east: -75.3 },
    timezone: 'America/Bogota',
    images: {
      tourism: [IMG.coffee, IMG.andes, 'https://images.unsplash.com/photo-1587595437263-4c3a1a2d4a1e?w=800&q=80&auto=format'],
      commerce: [IMG.coffee, 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80&auto=format'],
      events: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format'],
      general: [IMG.coffee, IMG.andes],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: IMG.coffee,
        marketplace: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=800&q=80&auto=format',
        eventos: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Medellín turismo Colombia', 'Comuna 13 Medellín', 'Jardín botánico Medellín'],
      commerce: ['Comercio Medellín', 'Centro Medellín mercado'],
      choco: ['Medellín Antioquia Colombia'],
      posts: ['Feria de las Flores Medellín', 'Eventos Medellín'],
    },
    eventCatalog: [
      { id: 'feria-flores', title: 'Feria de las Flores', category: 'Cultura', location: 'Medellín', latitude: 6.251, longitude: -75.563, month: 8, day: 1, durationDays: 10, wikipediaSearch: 'Feria de las Flores Medellín' },
    ],
    eventImageById: { 'feria-flores': 'https://images.unsplash.com/photo-1490759847868-88b4471ce44e7?w=800&q=80&auto=format' },
  },
  cartagena: {
    id: 'cartagena',
    label: 'Cartagena · Caribe',
    city: 'Cartagena',
    department: 'Bolívar',
    latitude: 10.391,
    longitude: -75.4794,
    bbox: { south: 10.2, west: -75.6, north: 10.5, east: -75.3 },
    timezone: 'America/Bogota',
    images: {
      tourism: [IMG.caribbean, 'https://images.unsplash.com/photo-1520637836862-4d197d753722?w=800&q=80&auto=format'],
      commerce: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format'],
      events: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format'],
      general: [IMG.caribbean],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: IMG.caribbean,
        marketplace: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format',
        eventos: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Cartagena Colombia murallas', 'Caribe colombiano playa', 'Cartagena turismo'],
      commerce: ['Mercado Cartagena', 'Gastronomía Cartagena'],
      choco: ['Cartagena de Indias Colombia'],
      posts: ['Festival Cartagena cultura', 'Eventos Cartagena'],
    },
    eventCatalog: [
      { id: 'festival-cine', title: 'Festival Internacional de Cine', category: 'Cultura', location: 'Cartagena', latitude: 10.399, longitude: -75.554, month: 3, day: 1, durationDays: 7, wikipediaSearch: 'Festival de Cine Cartagena' },
    ],
    eventImageById: { 'festival-cine': IMG.caribbean },
  },
  cali: {
    id: 'cali',
    label: 'Cali · Valle',
    city: 'Cali',
    department: 'Valle del Cauca',
    latitude: 3.4516,
    longitude: -76.532,
    bbox: { south: 3.2, west: -76.8, north: 3.6, east: -76.3 },
    timezone: 'America/Bogota',
    images: {
      tourism: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format', IMG.city],
      commerce: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format'],
      events: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format'],
      general: [IMG.city],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        marketplace: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format',
        eventos: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Cali Colombia salsa turismo', 'Cristo Rey Cali'],
      commerce: ['Comercio Cali Colombia'],
      choco: ['Cali Valle del Cauca'],
      posts: ['Feria Cali eventos', 'Festival salsa Cali'],
    },
    eventCatalog: [
      { id: 'feria-cali', title: 'Feria de Cali', category: 'Cultura', location: 'Cali', latitude: 3.437, longitude: -76.522, month: 12, day: 25, durationDays: 6, wikipediaSearch: 'Feria de Cali' },
    ],
    eventImageById: { 'feria-cali': 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format' },
  },
  colombia: {
    id: 'colombia',
    label: 'Colombia',
    city: 'Colombia',
    department: 'Colombia',
    latitude: 4.5709,
    longitude: -74.2973,
    timezone: 'America/Bogota',
    bbox: { south: -4.5, west: -79.5, north: 13.5, east: -66.5 },
    images: {
      tourism: [IMG.andes, IMG.caribbean, CHOCO_SLIDER_IMAGES.pacific],
      commerce: ['https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format'],
      events: ['https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format'],
      general: [IMG.andes],
      categories: {
        seguridad: IMG.security,
        movilidad: IMG.mobility,
        turismo: IMG.andes,
        marketplace: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80&auto=format',
        eventos: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80&auto=format',
        gobierno: IMG.gov,
      },
    },
    wikiSearches: {
      tourism: ['Turismo Colombia', 'Paisajes Colombia'],
      commerce: ['Comercio Colombia mercados'],
      choco: ['Colombia turismo'],
      posts: ['Eventos Colombia cultura'],
    },
    eventCatalog: [],
    eventImageById: {},
  },
};

export const DEFAULT_REGION_ID: RegionId = 'choco';

export function getRegionProfile(id: RegionId): RegionProfile {
  return REGION_PROFILES[id] ?? REGION_PROFILES.choco;
}

export function detectRegionFromCoords(lat: number, lng: number): RegionId {
  for (const id of ['choco', 'bogota', 'medellin', 'cartagena', 'cali'] as RegionId[]) {
    const r = REGION_PROFILES[id];
    const { south, west, north, east } = r.bbox;
    if (lat >= south && lat <= north && lng >= west && lng <= east) return id;
  }
  return 'colombia';
}

export function detectRegionFromPlaceName(text: string): RegionId | null {
  const t = text.toLowerCase();
  if (t.includes('chocó') || t.includes('choco') || t.includes('quibdó') || t.includes('quibdo') || t.includes('nuquí') || t.includes('nuqui')) return 'choco';
  if (t.includes('bogotá') || t.includes('bogota') || t.includes('cundinamarca')) return 'bogota';
  if (t.includes('medellín') || t.includes('medellin') || t.includes('antioquia')) return 'medellin';
  if (t.includes('cartagena') || t.includes('bolívar') || t.includes('bolivar')) return 'cartagena';
  if (t.includes('cali') || t.includes('valle del cauca')) return 'cali';
  return null;
}

export function resolveThemedImage(
  url: string | undefined,
  theme: 'tourism' | 'commerce' | 'events' | 'general',
  region: RegionProfile,
  index = 0,
): string {
  if (url && url.startsWith('http') && !url.includes('undefined')) return url;
  const pool = region.images[theme];
  return pool[index % pool.length] ?? region.images.general[0];
}

export function getRegionalExploreCategories(region: RegionProfile) {
  const c = region.images.categories;
  return [
    { id: '1', title: 'Seguridad Ciudadana', subtitle: `Alertas en ${region.city}`, icon: 'Shield', image: c.seguridad, route: '/(modules)/seguridad' },
    { id: '2', title: 'Movilidad Inteligente', subtitle: 'Rutas y transporte local', icon: 'Navigation', image: c.movilidad, route: '/(modules)/movilidad' },
    { id: '3', title: `Turismo ${region.city}`, subtitle: region.label, icon: 'Palmtree', image: c.turismo, route: '/(modules)/turismo' },
    { id: '4', title: 'Marketplace Local', subtitle: `Emprendimientos · ${region.city}`, icon: 'ShoppingBag', image: c.marketplace, route: '/(modules)/marketplace' },
    { id: '5', title: 'Eventos', subtitle: `Cultura · ${region.department}`, icon: 'Calendar', image: c.eventos, route: '/(modules)/eventos' },
    { id: '6', title: 'Gobierno Digital', subtitle: 'Trámites y servicios', icon: 'Landmark', image: c.gobierno, route: '/(modules)/gobierno' },
  ];
}
