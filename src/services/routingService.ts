import { CHOCO_COORDS } from '@/constants';
import { locationService } from '@/services/locationService';
import { densifyRouteCoordinates } from '@/utils/routeGeometry';

export interface RouteCoordinate {
  latitude: number;
  longitude: number;
}

export type RouteMode = 'driving' | 'walking' | 'cycling';

export interface RouteOption {
  id: string;
  label: string;
  mode: RouteMode;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: RouteCoordinate[];
  summary: string;
  durationLabel: string;
  etaLabel: string;
  mobilityHint: string;
  source: 'osrm' | 'estimated';
}

/** Perfiles válidos en OSRM v5 */
const OSRM_PROFILE: Record<RouteMode, string> = {
  driving: 'driving',
  walking: 'foot',
  cycling: 'cycling',
};

const OSRM_BASE = 'https://router.project-osrm.org/route/v1';

/** Velocidades urbanas Quibdó (m/s) para respaldo sin red */
const URBAN_SPEED_MS: Record<RouteMode, number> = {
  driving: 8.3,
  walking: 1.25,
  cycling: 3.5,
};

const MODE_LABELS: Record<RouteMode, string> = {
  driving: 'Vehículo / moto',
  walking: 'A pie',
  cycling: 'Bicicleta',
};

export const ROUTE_COLORS: Record<RouteMode, string> = {
  driving: '#0057FF',
  walking: '#00C853',
  cycling: '#FFB300',
};

const MODE_ORDER: RouteMode[] = ['driving', 'walking', 'cycling'];

/** Una ruta óptima por modo (menor tiempo). */
export function getBestRoutesByMode(routes: RouteOption[]): RouteOption[] {
  return MODE_ORDER.map((mode) =>
    routes
      .filter((r) => r.mode === mode)
      .sort((a, b) => a.durationSeconds - b.durationSeconds)[0],
  ).filter((r): r is RouteOption => Boolean(r));
}

/** Ruta recomendada: vehículo más rápido, o la más rápida disponible. */
export function getRecommendedRoute(routes: RouteOption[]): RouteOption | null {
  if (routes.length === 0) return null;
  const byMode = getBestRoutesByMode(routes);
  const pool = byMode.length > 0 ? byMode : routes;
  return (
    pool.find((r) => r.mode === 'driving') ??
    [...pool].sort((a, b) => a.durationSeconds - b.durationSeconds)[0]
  );
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(1, Math.round(seconds));
  if (s < 60) return `${s} seg`;
  const mins = Math.round(s / 60);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} h ${m} min` : `${h} h`;
}

function formatEta(seconds: number): string {
  const arrival = new Date(Date.now() + seconds * 1000);
  return arrival.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
}

function decodeGeometry(geometry: GeoJSON.LineString): RouteCoordinate[] {
  const raw = geometry.coordinates.map(([lon, lat]) => ({ latitude: lat, longitude: lon }));
  return densifyRouteCoordinates(raw, 20);
}

function enrichRoute(
  partial: Pick<
    RouteOption,
    'id' | 'label' | 'mode' | 'distanceMeters' | 'durationSeconds' | 'coordinates' | 'source'
  >,
): RouteOption {
  const durationLabel = formatDuration(partial.durationSeconds);
  const etaLabel = `Llegada ~${formatEta(partial.durationSeconds)}`;
  const mobilityHint = MODE_LABELS[partial.mode];
  const summary = `${formatDistance(partial.distanceMeters)} · ${durationLabel} · ${mobilityHint}`;
  return {
    ...partial,
    coordinates: densifyRouteCoordinates(partial.coordinates, 20),
    durationLabel,
    etaLabel,
    mobilityHint,
    summary,
  };
}

async function fetchOsrmRoute(
  mode: RouteMode,
  from: RouteCoordinate,
  to: RouteCoordinate,
  label: string,
  alternatives: boolean,
): Promise<RouteOption[]> {
  const profile = OSRM_PROFILE[mode];
  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url = `${OSRM_BASE}/${profile}/${coords}?overview=full&geometries=geojson&alternatives=${alternatives ? 'true' : 'false'}&steps=false`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    const response = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!response.ok) return [];
    const data = (await response.json()) as {
      code?: string;
      routes?: Array<{
        distance: number;
        duration: number;
        geometry: GeoJSON.LineString;
      }>;
    };

    if (data.code !== 'Ok' || !data.routes?.length) return [];

    return data.routes.map((route, index) =>
      enrichRoute({
        id: `${mode}-${index}-${Math.round(route.distance)}`,
        label: index === 0 ? label : `${label} · alternativa ${index + 1}`,
        mode,
        distanceMeters: Math.round(route.distance),
        durationSeconds: Math.max(1, Math.round(route.duration)),
        coordinates: decodeGeometry(route.geometry),
        source: 'osrm',
      }),
    );
  } catch {
    return [];
  }
}

function estimateDurationSeconds(distanceMeters: number, mode: RouteMode): number {
  return Math.max(mode === 'walking' ? 120 : 45, Math.round(distanceMeters / URBAN_SPEED_MS[mode]));
}

function buildFallbackRoutes(from: RouteCoordinate, to: RouteCoordinate): RouteOption[] {
  const dx = to.latitude - from.latitude;
  const dy = to.longitude - from.longitude;
  const mid = { latitude: from.latitude + dx * 0.5, longitude: from.longitude + dy * 0.5 };
  const detour = { latitude: from.latitude + dx * 0.35 + 0.004, longitude: from.longitude + dy * 0.35 - 0.003 };
  const riverside = { latitude: from.latitude + dx * 0.2, longitude: from.longitude + dy * 0.8 + 0.002 };

  const baseMeters = haversineMeters(from, to);

  const variants: Array<{
    id: string;
    label: string;
    mode: RouteMode;
    coords: RouteCoordinate[];
    pathFactor: number;
  }> = [
    { id: 'est-driving-main', label: 'Ruta principal', mode: 'driving', coords: [from, to], pathFactor: 1.15 },
    { id: 'est-driving-alt', label: 'Ruta alternativa', mode: 'driving', coords: [from, detour, mid, to], pathFactor: 1.35 },
    { id: 'est-walking', label: 'Ruta peatonal', mode: 'walking', coords: [from, riverside, to], pathFactor: 1.2 },
    { id: 'est-cycling', label: 'Ruta en bici', mode: 'cycling', coords: [from, mid, to], pathFactor: 1.18 },
  ];

  return variants.map((v) => {
    const distanceMeters = Math.round(baseMeters * v.pathFactor * (v.coords.length > 2 ? 1.12 : 1));
    const durationSeconds = estimateDurationSeconds(distanceMeters, v.mode);
    return enrichRoute({
      id: v.id,
      label: v.label,
      mode: v.mode,
      distanceMeters,
      durationSeconds,
      coordinates: densifyRouteCoordinates(v.coords, 20),
      source: 'estimated',
    });
  });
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

export async function getUserOrigin(): Promise<RouteCoordinate> {
  try {
    const location = await locationService.detectLocation();
    return { latitude: location.latitude, longitude: location.longitude };
  } catch {
    return { latitude: CHOCO_COORDS.latitude, longitude: CHOCO_COORDS.longitude };
  }
}

export async function fetchRouteOptions(
  from: RouteCoordinate,
  to: RouteCoordinate,
): Promise<RouteOption[]> {
  const [drivingRoutes, walkingRoutes, cyclingRoutes] = await Promise.all([
    fetchOsrmRoute('driving', from, to, 'En vehículo', true),
    fetchOsrmRoute('walking', from, to, 'A pie', false),
    fetchOsrmRoute('cycling', from, to, 'En bici', false),
  ]);

  const merged: RouteOption[] = [];

  drivingRoutes.forEach((r, i) => {
    merged.push(
      enrichRoute({
        ...r,
        id: `drive-${i}-${r.distanceMeters}`,
        label: i === 0 ? 'En vehículo · ruta rápida' : `En vehículo · alternativa ${i + 1}`,
      }),
    );
  });

  if (walkingRoutes[0]) {
    const w = walkingRoutes[0];
    merged.push(
      enrichRoute({
        ...w,
        id: `walk-${w.distanceMeters}`,
        label: 'A pie · tiempo peatonal',
      }),
    );
  }

  if (cyclingRoutes[0]) {
    const c = cyclingRoutes[0];
    merged.push(
      enrichRoute({
        ...c,
        id: `bike-${c.distanceMeters}`,
        label: 'En bici · ruta ciclovía',
      }),
    );
  }

  const fallback = buildFallbackRoutes(from, to);

  if (!merged.some((r) => r.mode === 'walking')) {
    const walk = fallback.find((r) => r.mode === 'walking');
    if (walk) merged.push(walk);
  }
  if (!merged.some((r) => r.mode === 'cycling')) {
    const bike = fallback.find((r) => r.mode === 'cycling');
    if (bike) merged.push(bike);
  }
  if (!merged.some((r) => r.mode === 'driving')) {
    const drive = fallback.find((r) => r.mode === 'driving');
    if (drive) merged.push(drive);
  }

  if (merged.length === 0) return fallback;

  return merged.slice(0, 6);
}
