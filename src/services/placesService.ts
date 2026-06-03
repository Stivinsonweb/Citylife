import AsyncStorage from '@react-native-async-storage/async-storage';
import { OSM_USER_AGENT, QUIBDO_BBOX, STORAGE_KEYS } from '@/constants';
import { MapMarker } from '@/types';
import { haversineKm } from '@/utils/geo';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const CACHE_TTL_MS = 1000 * 60 * 60 * 12;

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements: OverpassElement[];
}

interface NominatimResult {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  name?: string;
  type?: string;
  class?: string;
}

export interface PlaceSearchOrigin {
  latitude: number;
  longitude: number;
}

export interface PlaceSearchHit extends MapMarker {
  distanceKm: number;
  matchScore: number;
}

const SEARCH_CATEGORY_HINTS: Record<string, MapMarker['category'][]> = {
  hospital: ['security'],
  clinica: ['security'],
  clínica: ['security'],
  farmacia: ['security'],
  drogueria: ['security'],
  policia: ['security'],
  policía: ['security'],
  bomberos: ['security'],
  salud: ['security'],
  urgencias: ['security'],
  bus: ['mobility'],
  terminal: ['mobility'],
  transporte: ['mobility'],
  movilidad: ['mobility'],
  taxi: ['mobility'],
  aeropuerto: ['mobility'],
  iglesia: ['tourism'],
  catedral: ['tourism'],
  turismo: ['tourism'],
  museo: ['tourism'],
  mercado: ['commerce'],
  tienda: ['commerce'],
  comercio: ['commerce'],
  supermercado: ['commerce'],
  mall: ['commerce'],
  alcaldia: ['event'],
  alcaldía: ['event'],
  evento: ['event'],
  escuela: ['event'],
  colegio: ['event'],
  universidad: ['event'],
};

function normalizeSearchText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getMarkerHaystack(marker: MapMarker): string {
  return normalizeSearchText(
    `${marker.title} ${marker.description} ${marker.address ?? ''} ${CATEGORY_LABELS[marker.category]} ${marker.category}`,
  );
}

function scorePlaceRelevance(marker: MapMarker, query: string): number {
  const normalizedQuery = normalizeSearchText(query);
  if (!normalizedQuery) return 1;

  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  const title = normalizeSearchText(marker.title);
  const address = normalizeSearchText(marker.address ?? '');
  const description = normalizeSearchText(marker.description);
  const categoryLabel = normalizeSearchText(CATEGORY_LABELS[marker.category]);
  const haystack = getMarkerHaystack(marker);

  let totalScore = 0;

  for (const token of tokens) {
    let tokenScore = 0;

    if (title === token) tokenScore = 100;
    else if (title.startsWith(token)) tokenScore = 90;
    else if (title.includes(token)) tokenScore = 75;
    else if (address.includes(token)) tokenScore = 55;
    else if (description.includes(token)) tokenScore = 45;
    else if (categoryLabel.includes(token)) tokenScore = 40;
    else if (haystack.includes(token)) tokenScore = 30;

    for (const [hint, categories] of Object.entries(SEARCH_CATEGORY_HINTS)) {
      const normalizedHint = normalizeSearchText(hint);
      if (
        (token.includes(normalizedHint) || normalizedHint.includes(token)) &&
        categories.includes(marker.category)
      ) {
        tokenScore = Math.max(tokenScore, 50);
      }
    }

    if (tokenScore === 0) return 0;
    totalScore += tokenScore;
  }

  return totalScore;
}

function withDistance(marker: MapMarker, origin: PlaceSearchOrigin, matchScore: number): PlaceSearchHit {
  return {
    ...marker,
    distanceKm: haversineKm(origin.latitude, origin.longitude, marker.latitude, marker.longitude),
    matchScore,
  };
}

function sortSearchHits(hits: PlaceSearchHit[], hasQuery: boolean): PlaceSearchHit[] {
  return [...hits].sort((a, b) => {
    if (hasQuery && b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
    return a.distanceKm - b.distanceKm;
  });
}

function dedupeSearchHits(hits: PlaceSearchHit[], hasQuery: boolean): PlaceSearchHit[] {
  const seen = new Map<string, PlaceSearchHit>();
  for (const hit of hits) {
    const key = `${hit.title.toLowerCase()}|${hit.latitude.toFixed(4)}|${hit.longitude.toFixed(4)}`;
    const existing = seen.get(key);
    if (!existing || hit.matchScore > existing.matchScore || hit.distanceKm < existing.distanceKm) {
      seen.set(key, hit);
    }
  }
  return sortSearchHits(Array.from(seen.values()), hasQuery);
}

const FALLBACK_PLACES: MapMarker[] = [
  {
    id: 'fallback-hospital-sfa',
    title: 'Hospital San Francisco de Asís',
    description: 'Hospital principal de Quibdó',
    latitude: 5.6961876,
    longitude: -76.6610432,
    category: 'security',
    address: 'Carrera 1, Miraflores, Quibdó',
    source: 'fallback',
  },
  {
    id: 'fallback-aeropuerto',
    title: 'Aeropuerto El Caraño',
    description: 'Terminal aéreo del Chocó',
    latitude: 5.6906,
    longitude: -76.6412,
    category: 'mobility',
    address: 'Quibdó, Chocó',
    source: 'fallback',
  },
  {
    id: 'fallback-catedral',
    title: 'Catedral San Francisco de Asís',
    description: 'Patrimonio religioso y cultural',
    latitude: 5.6925,
    longitude: -76.6615,
    category: 'tourism',
    address: 'Centro, Quibdó',
    source: 'fallback',
  },
  {
    id: 'fallback-alcaldia',
    title: 'Alcaldía de Quibdó',
    description: 'Gobierno municipal',
    latitude: 5.6938,
    longitude: -76.6595,
    category: 'event',
    address: 'Centro, Quibdó',
    source: 'fallback',
  },
  {
    id: 'fallback-terminal',
    title: 'Terminal de Transporte',
    description: 'Rutas intermunicipales del Chocó',
    latitude: 5.6989,
    longitude: -76.6523,
    category: 'mobility',
    address: 'Quibdó',
    source: 'fallback',
  },
];

const CATEGORY_LABELS: Record<MapMarker['category'], string> = {
  security: 'Seguridad y salud',
  mobility: 'Movilidad',
  tourism: 'Turismo',
  commerce: 'Comercio',
  event: 'Eventos y servicios',
};

function categorize(tags: Record<string, string> = {}): MapMarker['category'] {
  const amenity = tags.amenity ?? '';
  const tourism = tags.tourism ?? '';
  const shop = tags.shop ?? '';

  if (['police', 'fire_station', 'hospital', 'clinic', 'pharmacy'].includes(amenity)) return 'security';
  if (['bus_station', 'ferry_terminal', 'taxi'].includes(amenity)) return 'mobility';
  if (tourism || ['place_of_worship', 'museum'].includes(amenity)) return 'tourism';
  if (['marketplace', 'mall'].includes(amenity) || ['supermarket', 'convenience', 'mall'].includes(shop)) {
    return 'commerce';
  }
  if (['townhall', 'community_centre', 'theatre', 'cinema', 'library'].includes(amenity)) return 'event';
  if (['school', 'university', 'college'].includes(amenity)) return 'event';
  return 'tourism';
}

function buildDescription(tags: Record<string, string>, category: MapMarker['category']): string {
  if (tags.amenity) return `${CATEGORY_LABELS[category]} · ${tags.amenity.replace(/_/g, ' ')}`;
  if (tags.tourism) return `${CATEGORY_LABELS[category]} · ${tags.tourism.replace(/_/g, ' ')}`;
  if (tags.shop) return `${CATEGORY_LABELS[category]} · ${tags.shop.replace(/_/g, ' ')}`;
  return CATEGORY_LABELS[category];
}

function elementToMarker(element: OverpassElement): MapMarker | null {
  const lat = element.lat ?? element.center?.lat;
  const lon = element.lon ?? element.center?.lon;
  if (lat == null || lon == null) return null;

  const tags = element.tags ?? {};
  const title = tags.name ?? tags['name:es'] ?? tags.brand;
  if (!title) return null;

  const category = categorize(tags);
  return {
    id: `osm-${element.type}-${element.id}`,
    title,
    description: buildDescription(tags, category),
    latitude: lat,
    longitude: lon,
    category,
    address: tags['addr:full'] ?? tags['addr:street'] ?? undefined,
    source: 'osm',
  };
}

function dedupeMarkers(markers: MapMarker[]): MapMarker[] {
  const seen = new Map<string, MapMarker>();
  for (const marker of markers) {
    const key = `${marker.title.toLowerCase()}|${marker.latitude.toFixed(4)}|${marker.longitude.toFixed(4)}`;
    if (!seen.has(key)) seen.set(key, marker);
  }
  return Array.from(seen.values()).sort((a, b) => a.title.localeCompare(b.title, 'es'));
}

async function fetchFromOverpass(): Promise<MapMarker[]> {
  const { south, west, north, east } = QUIBDO_BBOX;
  const query = `[out:json][timeout:30];
(
  node["amenity"~"police|hospital|clinic|pharmacy|bus_station|ferry_terminal|marketplace|place_of_worship|school|university|townhall|community_centre|theatre|cinema|fire_station"](${south},${west},${north},${east});
  way["amenity"~"police|hospital|clinic|pharmacy|bus_station|ferry_terminal|marketplace|place_of_worship|school|university|townhall|community_centre|theatre|cinema|fire_station"](${south},${west},${north},${east});
  node["tourism"~"attraction|museum|viewpoint"](${south},${west},${north},${east});
  way["tourism"~"attraction|museum|viewpoint"](${south},${west},${north},${east});
  node["shop"~"supermarket|convenience|mall"](${south},${west},${north},${east});
  way["shop"~"supermarket|convenience|mall"](${south},${west},${north},${east});
);
out center 80;`;

  const url = `${OVERPASS_URL}?data=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': OSM_USER_AGENT, Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Overpass API error: ${response.status}`);
  }

  const data = (await response.json()) as OverpassResponse;
  const markers = data.elements
    .map(elementToMarker)
    .filter((marker): marker is MapMarker => marker != null);

  return dedupeMarkers(markers);
}

async function readCache(): Promise<MapMarker[] | null> {
  const [raw, cachedAt] = await Promise.all([
    AsyncStorage.getItem(STORAGE_KEYS.MAP_PLACES),
    AsyncStorage.getItem(STORAGE_KEYS.MAP_PLACES_CACHE_TIME),
  ]);
  if (!raw || !cachedAt) return null;
  if (Date.now() - Number(cachedAt) > CACHE_TTL_MS) return null;
  return JSON.parse(raw) as MapMarker[];
}

async function writeCache(markers: MapMarker[]): Promise<void> {
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEYS.MAP_PLACES, JSON.stringify(markers)),
    AsyncStorage.setItem(STORAGE_KEYS.MAP_PLACES_CACHE_TIME, String(Date.now())),
  ]);
}

export const placesService = {
  async getPlaces(forceRefresh = false): Promise<{ markers: MapMarker[]; fromCache: boolean; fromApi: boolean }> {
    if (!forceRefresh) {
      const cached = await readCache();
      if (cached?.length) {
        return { markers: cached, fromCache: true, fromApi: false };
      }
    }

    try {
      const markers = await fetchFromOverpass();
      if (markers.length > 0) {
        await writeCache(markers);
        return { markers, fromCache: false, fromApi: true };
      }
    } catch {
      // fallback below
    }

    const cached = await readCache();
    if (cached?.length) {
      return { markers: cached, fromCache: true, fromApi: false };
    }

    return { markers: FALLBACK_PLACES, fromCache: false, fromApi: false };
  },

  filterNearbyPlaces(
    markers: MapMarker[],
    origin: PlaceSearchOrigin,
    query = '',
    limit = 10,
    category?: MapMarker['category'] | null,
  ): PlaceSearchHit[] {
    const trimmed = query.trim();
    const scoped = category ? markers.filter((m) => m.category === category) : markers;
    const hasQuery = trimmed.length > 0;

    const hits = scoped
      .map((marker) => {
        const matchScore = scorePlaceRelevance(marker, trimmed);
        return matchScore > 0 ? withDistance(marker, origin, matchScore) : null;
      })
      .filter((hit): hit is PlaceSearchHit => hit != null);

    return sortSearchHits(hits, hasQuery).slice(0, limit);
  },

  async searchPlaces(query: string, origin?: PlaceSearchOrigin): Promise<MapMarker[]> {
    const hits = await placesService.searchPlacesNear(query, [], origin);
    return hits;
  },

  async searchPlacesNear(
    query: string,
    localMarkers: MapMarker[],
    origin?: PlaceSearchOrigin,
    category?: MapMarker['category'] | null,
  ): Promise<PlaceSearchHit[]> {
    const trimmed = query.trim();
    const hasQuery = trimmed.length > 0;
    const searchOrigin = origin ?? {
      latitude: QUIBDO_BBOX.south + (QUIBDO_BBOX.north - QUIBDO_BBOX.south) / 2,
      longitude: QUIBDO_BBOX.west + (QUIBDO_BBOX.east - QUIBDO_BBOX.west) / 2,
    };

    const localHits = placesService.filterNearbyPlaces(localMarkers, searchOrigin, trimmed, 12, category);

    if (trimmed.length < 2) {
      return localHits;
    }

    const params = new URLSearchParams({
      q: `${trimmed}, Quibdó, Chocó, Colombia`,
      format: 'json',
      limit: '8',
      countrycodes: 'co',
      viewbox: `${QUIBDO_BBOX.west},${QUIBDO_BBOX.north},${QUIBDO_BBOX.east},${QUIBDO_BBOX.south}`,
      bounded: '1',
    });

    let remoteHits: PlaceSearchHit[] = [];
    try {
      const response = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
        headers: { 'User-Agent': OSM_USER_AGENT, Accept: 'application/json' },
      });

      if (response.ok) {
        const results = (await response.json()) as NominatimResult[];
        remoteHits = results
          .map((item) => {
            const title = item.name ?? item.display_name.split(',')[0];
            const itemCategory: MapMarker['category'] =
              item.class === 'amenity' && ['hospital', 'police', 'pharmacy'].includes(item.type ?? '')
                ? 'security'
                : item.class === 'amenity' && item.type === 'bus_station'
                  ? 'mobility'
                  : 'tourism';

            if (category && itemCategory !== category) return null;

            const marker: MapMarker = {
              id: `nominatim-${item.place_id}`,
              title,
              description: item.display_name,
              latitude: Number(item.lat),
              longitude: Number(item.lon),
              category: itemCategory,
              address: item.display_name,
              source: 'osm',
            };

            const matchScore = scorePlaceRelevance(marker, trimmed);
            if (matchScore <= 0) return null;
            return withDistance(marker, searchOrigin, matchScore);
          })
          .filter((hit): hit is PlaceSearchHit => hit != null);
      }
    } catch {
      // local results still useful
    }

    return dedupeSearchHits([...localHits, ...remoteHits], hasQuery).slice(0, 10);
  },

  getDirectionsUrl(marker: MapMarker): string {
    return `https://www.google.com/maps/dir/?api=1&destination=${marker.latitude},${marker.longitude}`;
  },
};
