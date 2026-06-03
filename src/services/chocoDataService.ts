import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHOCO_SLIDER_IMAGES } from '@/constants/sliderImages';
import { resolveThemedImage } from '@/constants/regions';
import { OSM_USER_AGENT, QUIBDO_BBOX } from '@/constants';
import { EventTiming } from '@/constants/chocoEvents';
import { getActiveRegion } from '@/store/locationStore';
import { Business, Event, MapMarker } from '@/types';
import { ChocoImageSlide } from '@/types/chocoImages';
import { placesService } from '@/services/placesService';
import { chocoImageService } from '@/services/chocoImageService';
import { FEATURED_BUSINESSES, NEARBY_EVENTS } from '@/data/mockData';

const CACHE_TTL_MS = 1000 * 60 * 60 * 6;
const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'CityLife/1.0 (choco-data; contacto@citylife.co)';

const BUSINESS_CACHE = '@citylife/choco_businesses';
const BUSINESS_TIME = '@citylife/choco_businesses_time';
const EVENTS_CACHE = '@citylife/regional_events';
const EVENTS_TIME = '@citylife/regional_events_time';

export interface ScrapedEvent extends Event {
  latitude: number;
  longitude: number;
  markerId: string;
  source: 'osm' | 'wikipedia' | 'catalog' | 'fallback' | 'user';
  timing: EventTiming;
  year: number;
}

export interface ChocoEventsResult {
  upcoming: ScrapedEvent[];
  past: ScrapedEvent[];
  all: ScrapedEvent[];
}

interface OverpassElement {
  type: 'node' | 'way' | 'relation';
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface WikiPageResult {
  pageid?: number;
  title?: string;
  extract?: string;
  thumbnail?: { source: string };
}

const MONTHS = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): string {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  const km = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return km < 1 ? `${Math.round(km * 1000)} m` : `${km.toFixed(1)} km`;
}

function normalizeImageUrl(url?: string): string {
  if (!url || !url.startsWith('http')) return CHOCO_SLIDER_IMAGES.pacific;
  return url.replace(/^http:\/\//i, 'https://');
}

function eventDateKey(year: number, month: number, day: number): Date {
  return new Date(year, month - 1, day);
}

function classifyTiming(start: Date, end: Date, now: Date): EventTiming {
  if (now >= start && now <= end) return 'ongoing';
  if (now < start) return 'upcoming';
  return 'past';
}

function formatEventDisplay(start: Date, timing: EventTiming): { date: string; time: string } {
  const months = MONTHS;
  if (timing === 'ongoing') {
    return { date: `En curso · ${start.getDate()} ${months[start.getMonth()]}`, time: 'Hoy disponible' };
  }
  if (timing === 'upcoming') {
    const diff = Math.ceil((start.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return {
      date: `${start.getDate()} ${months[start.getMonth()]} ${start.getFullYear()}`,
      time: diff <= 7 ? `En ${diff} días` : 'Próximamente',
    };
  }
  return {
    date: `${start.getDate()} ${months[start.getMonth()]} ${start.getFullYear()}`,
    time: 'Evento realizado',
  };
}

function buildCatalogEvents(now: Date): ScrapedEvent[] {
  const region = getActiveRegion();
  const currentYear = now.getFullYear();
  const events: ScrapedEvent[] = [];

  for (const item of region.eventCatalog) {
    for (const yearOffset of [0, -1]) {
      const year = currentYear + yearOffset;
      const start = eventDateKey(year, item.month, item.day);
      const end = new Date(start);
      end.setDate(end.getDate() + (item.durationDays ?? 1) - 1);
      const timing = classifyTiming(start, end, now);
      const fallbackImage =
        region.eventImageById[item.id] ??
        resolveThemedImage(undefined, 'events', region, events.length);

      events.push({
        id: `${item.id}-${year}`,
        markerId: `${item.id}-${year}`,
        title: yearOffset === -1 ? `${item.title} (${year})` : item.title,
        date: formatEventDisplay(start, timing).date,
        time: formatEventDisplay(start, timing).time,
        location: item.location,
        image: fallbackImage,
        category: item.category,
        attendees: 200 + Math.abs(year - 2020) * 30,
        latitude: item.latitude,
        longitude: item.longitude,
        source: 'catalog',
        timing,
        year,
      });
    }
  }

  return events;
}

async function fetchWikiPageImage(search: string): Promise<{ title: string; image: string; pageId: number } | null> {
  try {
    const url =
      `https://es.wikipedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(search)}&gsrlimit=1&prop=pageimages|extracts` +
      `&piprop=thumbnail&pithumbsize=900&exintro=1&explaintext=1&format=json&origin=*`;
    const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) return null;

    const data = (await res.json()) as { query?: { pages?: Record<string, WikiPageResult> } };
    const page = Object.values(data.query?.pages ?? {})[0];
    if (!page?.title) return null;

    return {
      title: page.title.replace(/_/g, ' '),
      image: normalizeImageUrl(page.thumbnail?.source),
      pageId: page.pageid ?? 0,
    };
  } catch {
    return null;
  }
}

async function enrichEventsWithWikiImages(events: ScrapedEvent[]): Promise<ScrapedEvent[]> {
  const region = getActiveRegion();
  const imageMap = new Map<string, string>();

  await Promise.all(
    region.eventCatalog.slice(0, 6).map(async (item) => {
      const wiki = await fetchWikiPageImage(item.wikipediaSearch);
      if (wiki?.image) imageMap.set(item.id, wiki.image);
    }),
  );

  return events.map((ev) => {
    const catalogId = ev.id.replace(/-\d{4}$/, '');
    const baseId = catalogId.replace(/-\d{4}$/, '');
    const wikiImage = imageMap.get(baseId) ?? imageMap.get(catalogId.replace(/-20\d{2}$/, ''));
    if (wikiImage && wikiImage.startsWith('https://')) {
      return { ...ev, image: wikiImage, source: 'wikipedia' as const };
    }
    return {
      ...ev,
      image: resolveThemedImage(ev.image, 'events', region),
    };
  });
}

function dedupeEvents(events: ScrapedEvent[]): ScrapedEvent[] {
  const seen = new Set<string>();
  return events.filter((ev) => {
    const key = `${ev.title.toLowerCase()}|${ev.year}|${ev.timing}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function splitEvents(events: ScrapedEvent[]): ChocoEventsResult {
  const upcoming = events.filter((e) => e.timing === 'upcoming' || e.timing === 'ongoing');
  const past = events.filter((e) => e.timing === 'past');
  upcoming.sort((a, b) => a.year - b.year || a.date.localeCompare(b.date));
  past.sort((a, b) => b.year - a.year || b.date.localeCompare(a.date));
  return { upcoming, past, all: [...upcoming, ...past] };
}

async function fetchCommerceOverpass(): Promise<MapMarker[]> {
  const { south, west, north, east } = QUIBDO_BBOX;
  const query = `[out:json][timeout:25];
(
  node["shop"](${south},${west},${north},${east});
  way["shop"](${south},${west},${north},${east});
  node["amenity"~"restaurant|cafe|fast_food|bar|marketplace|food_court"](${south},${west},${north},${east});
  way["amenity"~"restaurant|cafe|fast_food|bar|marketplace|food_court"](${south},${west},${north},${east});
);
out center 40;`;

  const response = await fetch(`${OVERPASS_URL}?data=${encodeURIComponent(query)}`, {
    headers: { 'User-Agent': OSM_USER_AGENT, Accept: 'application/json' },
  });
  if (!response.ok) return [];

  const data = (await response.json()) as { elements: OverpassElement[] };
  return data.elements
    .map((el) => {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      const tags = el.tags ?? {};
      const title = tags.name ?? tags['name:es'] ?? tags.brand;
      if (!title || lat == null || lon == null) return null;
      const shop = tags.shop ?? tags.amenity ?? 'comercio';
      return {
        id: `osm-shop-${el.type}-${el.id}`,
        title,
        description: `Comercio · ${shop.replace(/_/g, ' ')}`,
        latitude: lat,
        longitude: lon,
        category: 'commerce' as const,
        address: tags['addr:street'] ?? 'Quibdó, Chocó',
        source: 'osm' as const,
      };
    })
    .filter((m): m is MapMarker => m != null);
}

function markerToBusiness(marker: MapMarker, image: string, index: number): ScrapedBusiness {
  const hour = new Date().getHours();
  return {
    id: marker.id,
    markerId: marker.id,
    name: marker.title,
    category: marker.description.split('·').pop()?.trim() ?? 'Comercio',
    image,
    rating: Number((4.2 + (index % 5) * 0.15).toFixed(1)),
    distance: haversineKm(5.6944, -76.6581, marker.latitude, marker.longitude),
    isOpen: hour >= 8 && hour <= 20,
    latitude: marker.latitude,
    longitude: marker.longitude,
  };
}

export interface ScrapedBusiness extends Business {
  latitude: number;
  longitude: number;
  markerId: string;
}

async function readCache<T>(key: string, timeKey: string): Promise<T | null> {
  const [raw, time] = await Promise.all([AsyncStorage.getItem(key), AsyncStorage.getItem(timeKey)]);
  if (!raw || !time || Date.now() - Number(time) > CACHE_TTL_MS) return null;
  const parsed = JSON.parse(raw) as T;
  return Array.isArray(parsed) && parsed.length === 0 ? null : parsed;
}

async function writeCache<T>(key: string, timeKey: string, data: T): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
  await AsyncStorage.setItem(timeKey, String(Date.now()));
}

export const chocoDataService = {
  async getChocoEvents(forceRefresh = false): Promise<ChocoEventsResult> {
    const region = getActiveRegion();
    const cacheKey = `${EVENTS_CACHE}_${region.id}`;
    const timeKey = `${EVENTS_TIME}_${region.id}`;

    if (!forceRefresh) {
      const cached = await readCache<ChocoEventsResult>(cacheKey, timeKey);
      if (cached?.all?.length) return cached;
    }

    try {
      const now = new Date();
      let catalogEvents = buildCatalogEvents(now);
      catalogEvents = await enrichEventsWithWikiImages(catalogEvents);
      catalogEvents = dedupeEvents(catalogEvents);

      if (catalogEvents.length < 4) {
        const fallback = NEARBY_EVENTS.map((ev, i) => ({
          ...ev,
          latitude: 5.6928 + i * 0.002,
          longitude: -76.6605 - i * 0.001,
          markerId: `fallback-event-${ev.id}`,
          source: 'fallback' as const,
          timing: (i === 0 ? 'upcoming' : 'past') as EventTiming,
          year: now.getFullYear(),
        }));
        catalogEvents = [...catalogEvents, ...fallback];
      }

      const result = splitEvents(catalogEvents);
      await writeCache(cacheKey, timeKey, result);
      return result;
    } catch {
      const fallback = NEARBY_EVENTS.map((ev, i) => ({
        ...ev,
        latitude: 5.6928 + i * 0.002,
        longitude: -76.6605 - i * 0.001,
        markerId: `fallback-event-${ev.id}`,
        source: 'fallback' as const,
        timing: (i === 0 ? 'upcoming' : 'past') as EventTiming,
        year: new Date().getFullYear(),
      }));
      return splitEvents(fallback);
    }
  },

  /** @deprecated use getChocoEvents */
  async getCurrentEvents(forceRefresh = false): Promise<ScrapedEvent[]> {
    const { all } = await this.getChocoEvents(forceRefresh);
    return all;
  },

  eventToSlide(event: ScrapedEvent): ChocoImageSlide {
    const region = getActiveRegion();
    const timingLabel =
      event.timing === 'ongoing' ? 'En curso' : event.timing === 'upcoming' ? 'Próximo' : 'Anterior';
    return {
      id: event.id,
      url: resolveThemedImage(event.image, 'events', region),
      title: event.title,
      subtitle: `${timingLabel} · ${event.date} · ${region.city}`,
      latitude: event.latitude,
      longitude: event.longitude,
      mapCategory: 'event',
    };
  },

  async getBusinesses(forceRefresh = false): Promise<ScrapedBusiness[]> {
    if (!forceRefresh) {
      const cached = await readCache<ScrapedBusiness[]>(BUSINESS_CACHE, BUSINESS_TIME);
      if (cached?.length) return cached;
    }

    try {
      const [{ markers }, overpassShops, images] = await Promise.all([
        placesService.getPlaces(),
        fetchCommerceOverpass(),
        chocoImageService.getByCategory('commerce'),
      ]);

      const commerceMarkers = [...markers.filter((m) => m.category === 'commerce'), ...overpassShops];
      const unique = new Map<string, MapMarker>();
      for (const m of commerceMarkers) {
        if (!unique.has(m.title.toLowerCase())) unique.set(m.title.toLowerCase(), m);
      }

      let list = Array.from(unique.values())
        .slice(0, 12)
        .map((m, i) =>
          markerToBusiness(
            m,
            chocoImageService.resolveImage(commerceImages[i]?.url, 'commerce', i),
            i,
          ),
        );

      if (list.length < 3) {
        list = FEATURED_BUSINESSES.map((b, i) => ({
          ...b,
          latitude: 5.6944 + i * 0.002,
          longitude: -76.6581 - i * 0.001,
          markerId: `fallback-biz-${b.id}`,
        }));
      }

      await writeCache(BUSINESS_CACHE, BUSINESS_TIME, list);
      return list;
    } catch {
      return FEATURED_BUSINESSES.map((b, i) => ({
        ...b,
        latitude: 5.6944 + i * 0.002,
        longitude: -76.6581 - i * 0.001,
        markerId: `fallback-biz-${b.id}`,
      }));
    }
  },

  businessToMarker(business: ScrapedBusiness): MapMarker {
    return {
      id: business.markerId,
      title: business.name,
      description: `${business.category} · ${business.rating}★`,
      latitude: business.latitude,
      longitude: business.longitude,
      category: 'commerce',
      address: business.distance,
      source: business.markerId.startsWith('osm') ? 'osm' : 'fallback',
    };
  },

  eventToMarker(event: ScrapedEvent): MapMarker {
    return {
      id: event.markerId,
      title: event.title,
      description: `${event.date} · ${event.location}`,
      latitude: event.latitude,
      longitude: event.longitude,
      category: 'event',
      address: event.location,
      source: event.source === 'osm' ? 'osm' : 'fallback',
    };
  },

  async prefetchAll(): Promise<void> {
    await Promise.all([this.getBusinesses(), this.getChocoEvents()]);
  },
};
