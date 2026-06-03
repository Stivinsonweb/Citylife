import { ColorScheme } from '@/theme';
import { MapMarker } from '@/types';
import { RouteCoordinate } from '@/services/routingService';

export interface MapRouteLayer {
  id: string;
  coordinates: RouteCoordinate[];
  color: string;
  selected?: boolean;
  label?: string;
}

export interface IntelligentMapProps {
  markers: MapMarker[];
  colorScheme: ColorScheme;
  selectedMarkerId?: string | null;
  onMarkerPress?: (marker: MapMarker) => void;
  /** Varias rutas trazadas a la vez */
  routes?: MapRouteLayer[];
  /** @deprecated Usar `routes` */
  routeCoordinates?: RouteCoordinate[];
  routeColor?: string;
  routeId?: string | null;
  originCoordinate?: RouteCoordinate | null;
  /** Encuadre amplio de la ruta sin paneles UI */
  routeFocusMode?: boolean;
}

export const categoryColors: Record<MapMarker['category'], string> = {
  security: '#FF3D00',
  mobility: '#0057FF',
  tourism: '#00C853',
  commerce: '#FFB300',
  event: '#00C2FF',
};

export const MAP_ZOOM = 14;
