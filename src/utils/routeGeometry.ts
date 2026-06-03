import { RouteCoordinate } from '@/services/routingService';

/** Interpola puntos para que la polyline sea visible en el mapa */
export function densifyRouteCoordinates(
  coordinates: RouteCoordinate[],
  stepMeters = 25,
): RouteCoordinate[] {
  if (coordinates.length < 2) return coordinates;

  const result: RouteCoordinate[] = [coordinates[0]];

  for (let i = 1; i < coordinates.length; i++) {
    const a = coordinates[i - 1];
    const b = coordinates[i];
    const segmentMeters = haversineMeters(a, b);
    const steps = Math.max(1, Math.ceil(segmentMeters / stepMeters));

    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      result.push({
        latitude: a.latitude + (b.latitude - a.latitude) * t,
        longitude: a.longitude + (b.longitude - a.longitude) * t,
      });
    }
  }

  return result;
}

function haversineMeters(a: RouteCoordinate, b: RouteCoordinate): number {
  const R = 6371000;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function boundsFromCoordinates(coords: RouteCoordinate[]): {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
} | null {
  if (coords.length === 0) return null;
  let minLat = coords[0].latitude;
  let maxLat = coords[0].latitude;
  let minLng = coords[0].longitude;
  let maxLng = coords[0].longitude;
  for (const c of coords) {
    minLat = Math.min(minLat, c.latitude);
    maxLat = Math.max(maxLat, c.latitude);
    minLng = Math.min(minLng, c.longitude);
    maxLng = Math.max(maxLng, c.longitude);
  }
  return { minLat, maxLat, minLng, maxLng };
}
