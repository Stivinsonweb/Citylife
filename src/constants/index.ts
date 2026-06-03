export const APP_NAME = 'CityLife';
export const APP_TAGLINE = 'Tu ciudad inteligente';
export const DEFAULT_CITY = 'Quibdó';
export const DEFAULT_REGION = 'Chocó, Colombia';

export const STORAGE_KEYS = {
  ONBOARDING_COMPLETE: '@citylife/onboarding_complete',
  AUTH_TOKEN: '@citylife/auth_token',
  USER_DATA: '@citylife/user_data',
  THEME: '@citylife/theme',
  MERCHANT_STORE: '@citylife/merchant_store',
  CHAT_CONVERSATIONS: '@citylife/chat_conversations',
  CHAT_MESSAGES: '@citylife/chat_messages',
  FRIENDSHIPS: '@citylife/friendships',
  BLOCKED_USERS: '@citylife/blocked_users',
  USER_REPORTS: '@citylife/user_reports',
  USER_PRESENCE: '@citylife/user_presence',
  NOTIFICATIONS: '@citylife/notifications',
  USER_SETTINGS: '@citylife/user_settings',
  MAP_PLACES: '@citylife/map_places',
  MAP_PLACES_CACHE_TIME: '@citylife/map_places_cache_time',
  CITIZEN_POSTS: '@citylife/citizen_posts',
  HIDDEN_POSTS: '@citylife/hidden_posts',
  RECOVERY_CODES: '@citylife/recovery_codes',
  USERS_REGISTRY: '@citylife/users_registry',
  USER_EVENTS: '@citylife/user_events',
  USER_TOURISM: '@citylife/user_tourism',
  WALLET_BALANCE: '@citylife/wallet_balance',
  WALLET_TRANSACTIONS: '@citylife/wallet_transactions',
  CART_ITEMS: '@citylife/cart_items',
  CHOCO_IMAGES: '@citylife/choco_images',
  CHOCO_IMAGES_CACHE_TIME: '@citylife/choco_images_cache_time',
  INCIDENT_REPORTS: '@citylife/incident_reports',
} as const;

export const INCIDENT_RECIPIENT_OPTIONS = [
  { id: 'policia', label: 'Policía Nacional', role: 'policia' as const },
  { id: 'bombero', label: 'Cuerpo de Bomberos', role: 'bombero' as const },
  { id: 'admin', label: 'Alcaldía / Administración', role: 'admin' as const },
  { id: 'superadmin', label: 'Administración CityLife', role: 'superadmin' as const },
];

export const CHOCO_COORDS = {
  latitude: 5.6944,
  longitude: -76.6581,
  latitudeDelta: 0.06,
  longitudeDelta: 0.06,
} as const;

export const QUIBDO_BBOX = {
  south: 5.67,
  west: -76.69,
  north: 5.72,
  east: -76.63,
} as const;

export const OSM_USER_AGENT = 'CityLife/1.0 (citylife-app; contacto@citylife.co)';

export const TAB_ROUTES = {
  HOME: '/(tabs)',
  EXPLORE: '/(tabs)/explore',
  MAP: '/(tabs)/map',
  CHAT: '/(tabs)/chat',
  PROFILE: '/(tabs)/profile',
} as const;
