import {
  Activity,
  Business,
  Event,
  ExploreCategory,
  MapMarker,
  OnboardingSlide,
  QuickAccess,
  TourismSpot,
  Transaction,
  UrbanAlert,
  WalletCard,
} from '@/types';
import { ONBOARDING_IMAGE_URLS } from '@/constants/sliderImages';

/** Sin usuario demo; perfiles salen del registro y publicaciones reales. */
export const MOCK_USER = null;

export const ONBOARDING_SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    title: 'Descubre el Pacífico Colombiano',
    subtitle: 'Nuquí, Capurganá y la magia del Chocó te esperan.',
    image: ONBOARDING_IMAGE_URLS[0],
    imageFit: 'cover',
  },
  {
    id: '2',
    title: 'Bienvenido a CityLife',
    subtitle: 'Seguridad, movilidad, turismo y servicios urbanos en una sola app.',
    image: ONBOARDING_IMAGE_URLS[1],
    imageFit: 'cover',
  },
];

export const QUICK_ACCESSES: QuickAccess[] = [
  { id: '1', label: 'Seguridad', icon: 'Shield', route: '/(modules)/seguridad', color: '#FF3D00' },
  { id: '2', label: 'Movilidad', icon: 'Navigation', route: '/(modules)/movilidad', color: '#0057FF' },
  { id: '3', label: 'Turismo', icon: 'Palmtree', route: '/(modules)/turismo', color: '#00C853' },
  { id: '4', label: 'Eventos', icon: 'Calendar', route: '/(modules)/eventos', color: '#FFB300' },
  { id: '5', label: 'Market', icon: 'ShoppingBag', route: '/(modules)/marketplace', color: '#00C2FF' },
  { id: '6', label: 'Chat', icon: 'MessageCircle', route: '/(tabs)/chat', color: '#7C3AED' },
  { id: '7', label: 'Gobierno', icon: 'Landmark', route: '/(modules)/gobierno', color: '#64748B' },
  { id: '8', label: 'Emergencia', icon: 'Siren', route: '/(modules)/seguridad?emergency=1', color: '#FF3D00' },
];

export const URBAN_ALERTS: UrbanAlert[] = [];
export const TOURISM_SPOTS: TourismSpot[] = [];
export const FEATURED_BUSINESSES: Business[] = [];
export const NEARBY_EVENTS: Event[] = [];
export const RECENT_ACTIVITIES: Activity[] = [];

export const WALLET_CARDS: WalletCard[] = [
  {
    id: '1',
    type: 'balance',
    label: 'Saldo disponible',
    value: '$0',
    gradient: ['#0057FF', '#00C2FF'],
  },
];

export const TRANSACTIONS: Transaction[] = [];
export const MAP_MARKERS: MapMarker[] = [];

export const EXPLORE_CATEGORIES: ExploreCategory[] = [
  {
    id: '1',
    title: 'Seguridad Ciudadana',
    subtitle: 'Alertas, reportes y emergencias',
    icon: 'Shield',
    image: 'https://images.unsplash.com/photo-1582407947304-4a774543ba08?w=600&q=80',
    route: '/(modules)/seguridad',
  },
  {
    id: '2',
    title: 'Movilidad Inteligente',
    subtitle: 'Rutas, transporte y tráfico',
    icon: 'Navigation',
    image: 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?w=600&q=80',
    route: '/(modules)/movilidad',
  },
  {
    id: '3',
    title: 'Turismo Chocó',
    subtitle: 'Pacífico, playas y ecoturismo',
    icon: 'Palmtree',
    image: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=600&q=80',
    route: '/(modules)/turismo',
  },
  {
    id: '4',
    title: 'Marketplace Local',
    subtitle: 'Emprendimientos del Chocó',
    icon: 'ShoppingBag',
    image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=600&q=80',
    route: '/(modules)/marketplace',
  },
  {
    id: '5',
    title: 'Eventos',
    subtitle: 'Cultura afrocolombiana',
    icon: 'Calendar',
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&q=80',
    route: '/(modules)/eventos',
  },
  {
    id: '6',
    title: 'Gobierno Digital',
    subtitle: 'Trámites y servicios',
    icon: 'Landmark',
    image: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&q=80',
    route: '/(modules)/gobierno',
  },
];

export const HERO_BANNER = {
  title: 'Tu ciudad, datos reales',
  subtitle: 'Publica, conecta y explora Quibdó con CityLife',
  image: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80',
  cta: 'Explorar',
};
