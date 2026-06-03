import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHOCO_SLIDER_IMAGES, SLIDER_FALLBACK_URI } from '@/constants/sliderImages';
import { resolveThemedImage } from '@/constants/regions';
import { STORAGE_KEYS } from '@/constants';
import { getActiveRegion } from '@/store/locationStore';
import { ChocoImage, ChocoImageCategory } from '@/types/chocoImages';

const CACHE_TTL_MS = 1000 * 60 * 60 * 24;
const USER_AGENT = 'CityLife/1.0 (choco-images; contacto@citylife.co)';

const LOCATION_HINTS: { keywords: string[]; lat: number; lng: number; mapCategory: ChocoImage['mapCategory'] }[] = [
  { keywords: ['nuquí', 'nuqui', 'ballena'], lat: 5.712, lng: -77.271, mapCategory: 'tourism' },
  { keywords: ['capurganá', 'capurgana'], lat: 8.625, lng: -77.354, mapCategory: 'tourism' },
  { keywords: ['bahía solano', 'bahia solano'], lat: 5.691, lng: -77.402, mapCategory: 'tourism' },
  { keywords: ['atrato', 'selva', 'rainforest'], lat: 5.72, lng: -76.68, mapCategory: 'tourism' },
  { keywords: ['quibdó', 'quibdo', 'malecón', 'malecon'], lat: 5.6944, lng: -76.6581, mapCategory: 'tourism' },
  { keywords: ['mercado', 'comercio', 'artesan', 'gastronom', 'restaurant', 'sancocho'], lat: 5.6935, lng: -76.6598, mapCategory: 'commerce' },
  { keywords: ['festival', 'marimba', 'cultura', 'evento'], lat: 5.6928, lng: -76.6605, mapCategory: 'event' },
  { keywords: ['pacífico', 'pacifico', 'playa', 'beach'], lat: 5.71, lng: -77.25, mapCategory: 'tourism' },
];

const FALLBACK: ChocoImage[] = [
  { id: 'fb-1', url: CHOCO_SLIDER_IMAGES.pacific, title: 'Pacífico colombiano', category: 'choco', source: 'fallback', latitude: 5.71, longitude: -77.25, mapCategory: 'tourism' },
  { id: 'fb-2', url: CHOCO_SLIDER_IMAGES.whales, title: 'Ballenas en Nuquí', category: 'tourism', source: 'fallback', latitude: 5.712, longitude: -77.271, mapCategory: 'tourism' },
  { id: 'fb-3', url: CHOCO_SLIDER_IMAGES.beach, title: 'Playas del Chocó', category: 'tourism', source: 'fallback', latitude: 5.691, longitude: -77.402, mapCategory: 'tourism' },
  { id: 'fb-4', url: CHOCO_SLIDER_IMAGES.river, title: 'Selva del Atrato', category: 'choco', source: 'fallback', latitude: 5.72, longitude: -76.68, mapCategory: 'tourism' },
  { id: 'fb-5', url: CHOCO_SLIDER_IMAGES.market, title: 'Gastronomía local', category: 'commerce', source: 'fallback', latitude: 5.6935, longitude: -76.6598, mapCategory: 'commerce' },
  { id: 'fb-6', url: CHOCO_SLIDER_IMAGES.culture, title: 'Artesanías chocoanas', category: 'commerce', source: 'fallback', latitude: 5.694, longitude: -76.6585, mapCategory: 'commerce' },
  { id: 'fb-7', url: CHOCO_SLIDER_IMAGES.market, title: 'Sancocho del Pacífico', category: 'commerce', source: 'fallback', latitude: 5.6938, longitude: -76.6592, mapCategory: 'commerce' },
  { id: 'fb-8', url: CHOCO_SLIDER_IMAGES.culture, title: 'Festival del Pacífico', category: 'posts', source: 'fallback', latitude: 5.6928, longitude: -76.6605, mapCategory: 'event' },
  { id: 'fb-9', url: CHOCO_SLIDER_IMAGES.beach, title: 'Bahía Solano', category: 'tourism', source: 'fallback', latitude: 5.691, longitude: -77.402, mapCategory: 'tourism' },
  { id: 'fb-10', url: CHOCO_SLIDER_IMAGES.city, title: 'Mercado municipal Quibdó', category: 'posts', source: 'fallback', latitude: 5.6935, longitude: -76.6598, mapCategory: 'commerce' },
];

const SEARCH_QUERIES: Record<ChocoImageCategory, string[]> = {
  tourism: ['Nuquí Chocó Colombia', 'Capurganá beach Colombia', 'Bahía Solano Pacific'],
  commerce: ['Quibdó mercado Colombia', 'Colombian artisan crafts', 'Pacific coast restaurant'],
  choco: ['Quibdó Chocó Colombia', 'Atrato river Colombia', 'Chocó rainforest Pacific'],
  posts: ['Chocó Colombia culture', 'Pacific Colombia community', 'Quibdó city Colombia'],
};

interface WikiPage {
  pageid?: number;
  title?: string;
  thumbnail?: { source: string };
}

interface WikiResponse {
  query?: { pages?: Record<string, WikiPage> };
}

function normalizeUrl(url: string): string {
  return url.replace(/^http:\/\//i, 'https://');
}

function attachLocation(img: ChocoImage): ChocoImage {
  const region = getActiveRegion();
  const haystack = `${img.title} ${img.category}`.toLowerCase();
  for (const hint of LOCATION_HINTS) {
    if (hint.keywords.some((k) => haystack.includes(k))) {
      return { ...img, latitude: hint.lat, longitude: hint.lng, mapCategory: hint.mapCategory };
    }
  }
  return {
    ...img,
    latitude: region.latitude,
    longitude: region.longitude,
    mapCategory: img.category === 'commerce' ? 'commerce' : img.category === 'posts' ? 'event' : 'tourism',
  };
}

function regionalFallbackPool(category: ChocoImageCategory): ChocoImage[] {
  const region = getActiveRegion();
  const theme =
    category === 'tourism' ? 'tourism' : category === 'commerce' ? 'commerce' : category === 'posts' ? 'events' : 'general';
  const pool = region.images[theme === 'general' ? 'general' : theme];
  const titles: Record<ChocoImageCategory, string[]> = {
    tourism: ['Turismo local', 'Destinos', 'Paisajes', 'Ecoturismo'],
    commerce: ['Comercio local', 'Mercado', 'Emprendimientos', 'Gastronomía'],
    choco: [region.city, region.label, 'Cultura local', 'Tradición'],
    posts: ['Eventos', 'Cultura', 'Comunidad', 'Festivales'],
  };
  return pool.map((url, i) => ({
    id: `reg-fb-${region.id}-${category}-${i}`,
    url: resolveThemedImage(url, theme === 'general' ? 'general' : theme, region, i),
    title: titles[category][i % titles[category].length],
    category,
    source: 'fallback' as const,
    latitude: region.latitude,
    longitude: region.longitude,
    mapCategory: category === 'commerce' ? 'commerce' : category === 'posts' ? 'event' : 'tourism',
  }));
}

function ensureMinimum(images: ChocoImage[], category: ChocoImageCategory, min = 4): ChocoImage[] {
  const enriched = enrichImages(images);
  if (enriched.length >= min) return enriched.slice(0, 12);
  return enrichImages([...enriched, ...regionalFallbackPool(category)]).slice(0, 12);
}

async function scrapeWikipediaImages(search: string, category: ChocoImageCategory, limit = 4): Promise<ChocoImage[]> {
  const url =
    `https://es.wikipedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(search)}&gsrnamespace=0&gsrlimit=${limit}` +
    `&prop=pageimages&piprop=thumbnail&pithumbsize=900&format=json&origin=*`;

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) return [];

  const data = (await res.json()) as WikiResponse;
  const pages = data.query?.pages ?? {};

  return Object.values(pages)
    .filter((p) => p.thumbnail?.source)
    .map((p, i) => ({
      id: `wiki-${category}-${p.pageid ?? i}`,
      url: normalizeUrl(p.thumbnail!.source),
      title: (p.title ?? search).replace(/_/g, ' '),
      category,
      source: 'wikipedia' as const,
    }));
}

async function scrapeCommonsImages(search: string, category: ChocoImageCategory, limit = 3): Promise<ChocoImage[]> {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(search)}&gsrnamespace=6&gsrlimit=${limit}` +
    `&prop=imageinfo&iiprop=url&iiurlwidth=900&format=json&origin=*`;

  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!res.ok) return [];

  const data = (await res.json()) as {
    query?: { pages?: Record<string, { pageid?: number; imageinfo?: { thumburl?: string; url?: string }[] }> };
  };
  const pages = data.query?.pages ?? {};

  return Object.values(pages)
    .map((p) => p.imageinfo?.[0]?.thumburl ?? p.imageinfo?.[0]?.url)
    .filter(Boolean)
    .map((imageUrl, i) => ({
      id: `commons-${category}-${i}-${search.slice(0, 8)}`,
      url: normalizeUrl(imageUrl as string),
      title: search,
      category,
      source: 'wikimedia' as const,
    }));
}

async function fetchCategoryImages(category: ChocoImageCategory): Promise<ChocoImage[]> {
  const region = getActiveRegion();
  const queries = region.wikiSearches[category] ?? SEARCH_QUERIES[category];
  const scraped: ChocoImage[] = [];

  for (const q of queries) {
    try {
      const wiki = await scrapeWikipediaImages(q, category, 3);
      scraped.push(...wiki);
      if (scraped.length < 8) {
        const commons = await scrapeCommonsImages(q, category, 2);
        scraped.push(...commons);
      }
    } catch {
      /* fallback below */
    }
  }

  return ensureMinimum(scraped, category);
}

function enrichImages(images: ChocoImage[]): ChocoImage[] {
  const region = getActiveRegion();
  return dedupeByUrl(
    images.map((img, i) => {
      const theme =
        img.category === 'tourism' ? 'tourism' : img.category === 'commerce' ? 'commerce' : img.category === 'posts' ? 'events' : 'general';
      const url = resolveThemedImage(normalizeUrl(img.url), theme, region, i);
      return attachLocation({ ...img, url });
    }),
  );
}

function dedupeByUrl(images: ChocoImage[]): ChocoImage[] {
  const seen = new Set<string>();
  return images.filter((img) => {
    if (!img.url || seen.has(img.url)) return false;
    seen.add(img.url);
    return true;
  });
}

function isValidCache(data: unknown): data is ChocoImage[] {
  return Array.isArray(data) && data.length > 0 && data.every((item) => item && typeof item.url === 'string');
}

export const chocoImageService = {
  async getByCategory(category: ChocoImageCategory): Promise<ChocoImage[]> {
    const region = getActiveRegion();
    const cacheKey = `${STORAGE_KEYS.CHOCO_IMAGES}_${region.id}_${category}`;
    const timeKey = `${STORAGE_KEYS.CHOCO_IMAGES_CACHE_TIME}_${region.id}_${category}`;

    try {
      const cachedTime = await AsyncStorage.getItem(timeKey);
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached && cachedTime && Date.now() - Number(cachedTime) < CACHE_TTL_MS) {
        const parsed = JSON.parse(cached) as unknown;
        if (isValidCache(parsed)) {
          return enrichImages(parsed);
        }
      }
    } catch {
      /* refresh */
    }

    const images = await fetchCategoryImages(category);
    await AsyncStorage.setItem(cacheKey, JSON.stringify(images));
    await AsyncStorage.setItem(timeKey, String(Date.now()));
    return images;
  },

  async getSliderImages(): Promise<ChocoImage[]> {
    try {
      const [tourism, commerce, choco] = await Promise.all([
        this.getByCategory('tourism'),
        this.getByCategory('commerce'),
        this.getByCategory('choco'),
      ]);
      const merged = dedupeByUrl([...choco.slice(0, 4), ...tourism.slice(0, 4), ...commerce.slice(0, 4)]);
      if (merged.length >= 3) return merged.slice(0, 10);
    } catch {
      /* use fallback */
    }
    return ensureMinimum(FALLBACK, 'choco', 6);
  },

  async getPostSuggestions(): Promise<ChocoImage[]> {
    return this.getByCategory('posts');
  },

  async prefetchAll(): Promise<void> {
    await Promise.all([
      this.getByCategory('tourism'),
      this.getByCategory('commerce'),
      this.getByCategory('choco'),
      this.getByCategory('posts'),
    ]);
  },

  async clearCache(): Promise<void> {
    const keys = ['tourism', 'commerce', 'choco', 'posts'] as const;
    const regions = ['choco', 'bogota', 'medellin', 'cartagena', 'cali', 'colombia'];
    await Promise.all(
      regions.flatMap((reg) =>
        keys.flatMap((cat) => [
          AsyncStorage.removeItem(`${STORAGE_KEYS.CHOCO_IMAGES}_${reg}_${cat}`),
          AsyncStorage.removeItem(`${STORAGE_KEYS.CHOCO_IMAGES_CACHE_TIME}_${reg}_${cat}`),
          AsyncStorage.removeItem(`${STORAGE_KEYS.CHOCO_IMAGES}_${cat}`),
          AsyncStorage.removeItem(`${STORAGE_KEYS.CHOCO_IMAGES_CACHE_TIME}_${cat}`),
        ]),
      ),
    );
  },

  getFallback(category?: ChocoImageCategory): ChocoImage[] {
    if (!category) return regionalFallbackPool('choco');
    return regionalFallbackPool(category);
  },

  resolveImage(url: string | undefined, theme: 'tourism' | 'commerce' | 'events' | 'general', index = 0): string {
    return resolveThemedImage(url, theme, getActiveRegion(), index);
  },
};
