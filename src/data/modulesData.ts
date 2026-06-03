export interface MobilityRoute {
  id: string;
  name: string;
  from: string;
  to: string;
  duration: string;
  price: string;
  status: 'normal' | 'delayed' | 'closed';
}

export interface GovernmentService {
  id: string;
  title: string;
  description: string;
  status: 'available' | 'pending' | 'closed';
  eta?: string;
}

export interface MarketplaceProduct {
  id: string;
  name: string;
  seller: string;
  price: string;
  priceAmount: number;
  image: string;
  category: string;
  latitude?: number;
  longitude?: number;
}

export interface CityAIMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export interface SecurityContact {
  id: string;
  name: string;
  phone: string;
  type: 'police' | 'fire' | 'health' | 'community';
}

export const MOBILITY_ROUTES: MobilityRoute[] = [];
export const GOVERNMENT_SERVICES: GovernmentService[] = [];
export const MARKETPLACE_PRODUCTS: MarketplaceProduct[] = [];

export const SECURITY_CONTACTS: SecurityContact[] = [
  { id: '1', name: 'Policía Nacional', phone: '123', type: 'police' },
  { id: '2', name: 'Bomberos Quibdó', phone: '119', type: 'fire' },
  { id: '3', name: 'Hospital San Francisco', phone: '606-670-0123', type: 'health' },
  { id: '4', name: 'Red Comunitaria Pacífico', phone: '300-555-0199', type: 'community' },
];

export const CITYAI_SUGGESTIONS = [
  '¿Qué hacer en Nuquí?',
  'Rutas de transporte hoy',
  'Eventos esta semana',
  'Trámites de gobierno',
];

export const CITYAI_RESPONSES: Record<string, string> = {
  default: 'Soy CityAI, tu asistente offline del Chocó. Puedo ayudarte con turismo, movilidad, eventos y trámites locales.',
  nuqui: 'Nuquí es ideal para avistamiento de ballenas (jul-oct), ecoturismo y playas vírgenes. Recomendamos reservar con operadores locales certificados.',
  transporte: 'Hoy la Ruta Urbana Malecón tiene demoras por lluvia. Ruta Nuquí Express opera con normalidad desde Terminal Quibdó.',
  eventos: 'Esta semana: Festival de Marimba (15 Jun) en Plaza Cívica y Mercado Campesino (18 Jun) en Mercado Municipal.',
  tramites: 'Puedes pagar impuesto predial y solicitar certificado de residencia desde Gobierno Digital. Tiempo estimado: 2-5 días hábiles.',
  seguridad: 'Para emergencias marca 123. Puedes reportar incidentes desde el módulo Seguridad. Mantén activadas las alertas urbanas.',
};

export const getCityAIResponse = (input: string): string => {
  const text = input.toLowerCase();
  if (text.includes('nuquí') || text.includes('nuqui') || text.includes('ballena')) return CITYAI_RESPONSES.nuqui;
  if (text.includes('transporte') || text.includes('ruta') || text.includes('movilidad')) return CITYAI_RESPONSES.transporte;
  if (text.includes('evento') || text.includes('festival') || text.includes('marimba')) return CITYAI_RESPONSES.eventos;
  if (text.includes('trámite') || text.includes('tramite') || text.includes('gobierno') || text.includes('impuesto')) return CITYAI_RESPONSES.tramites;
  if (text.includes('seguridad') || text.includes('emergencia') || text.includes('policía')) return CITYAI_RESPONSES.seguridad;
  return CITYAI_RESPONSES.default;
};
