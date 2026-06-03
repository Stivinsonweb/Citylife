export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export function haversineKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatDistanceKm(km: number): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${km.toFixed(1)} km`;
}

export function sortByDistance<T extends { latitude: number; longitude: number }>(
  items: T[],
  originLat: number,
  originLon: number,
): T[] {
  return [...items].sort((a, b) => {
    const da = haversineKm(originLat, originLon, a.latitude, a.longitude);
    const db = haversineKm(originLat, originLon, b.latitude, b.longitude);
    return da - db;
  });
}

const FOOD_KEYWORDS = [
  'restaurant',
  'restaurante',
  'cafe',
  'café',
  'comida',
  'food',
  'gastronom',
  'sancocho',
  'bar',
  'marketplace',
  'food_court',
  'fast_food',
  'bebida',
  'café',
  'panader',
  'asadero',
];

export function isFoodBusiness(category: string, name = ''): boolean {
  const text = `${category} ${name}`.toLowerCase();
  return FOOD_KEYWORDS.some((kw) => text.includes(kw));
}

export function isFoodProduct(category: string, name = ''): boolean {
  return isFoodBusiness(category, name);
}
