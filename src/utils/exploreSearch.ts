import { QuickAccess, UrbanAlert, Activity } from '@/types';
import { ScrapedEvent } from '@/services/chocoDataService';

export type ExploreSearchItemType =
  | 'category'
  | 'service'
  | 'tourism'
  | 'business'
  | 'event'
  | 'alert'
  | 'activity';

export interface ExploreSearchItem {
  id: string;
  type: ExploreSearchItemType;
  title: string;
  subtitle: string;
  keywords: string;
  route?: string;
  entityId?: string;
}

const TYPE_LABELS: Record<ExploreSearchItemType, string> = {
  category: 'Categoría',
  service: 'Servicio',
  tourism: 'Turismo',
  business: 'Comercio',
  event: 'Evento',
  alert: 'Alerta',
  activity: 'Actividad',
};

export function getExploreSearchTypeLabel(type: ExploreSearchItemType): string {
  return TYPE_LABELS[type];
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function matchesQuery(item: ExploreSearchItem, query: string): boolean {
  const haystack = normalize(`${item.title} ${item.subtitle} ${item.keywords}`);
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  return terms.every((term) => haystack.includes(term));
}

export function filterExploreItems(items: ExploreSearchItem[], query: string): ExploreSearchItem[] {
  const trimmed = query.trim();
  if (trimmed.length < 1) return [];
  return items.filter((item) => matchesQuery(item, trimmed));
}

interface BuildExploreIndexParams {
  categories: { id: string; title: string; subtitle: string; route: string }[];
  quickAccess: QuickAccess[];
  tourismSpots: { id: string; name: string; location: string; category: string }[];
  businesses: { id: string; name: string; category: string }[];
  events: ScrapedEvent[];
  alerts: UrbanAlert[];
  activities: Activity[];
}

export function buildExploreSearchIndex(params: BuildExploreIndexParams): ExploreSearchItem[] {
  const items: ExploreSearchItem[] = [];

  params.categories.forEach((c) => {
    items.push({
      id: `cat-${c.id}`,
      type: 'category',
      title: c.title,
      subtitle: c.subtitle,
      keywords: `${c.title} ${c.subtitle} modulo categoria`,
      route: c.route,
    });
  });

  params.quickAccess.forEach((q) => {
    items.push({
      id: `qa-${q.id}`,
      type: 'service',
      title: q.label,
      subtitle: 'Acceso rápido',
      keywords: `${q.label} servicio acceso rapido`,
      route: q.route,
    });
  });

  params.tourismSpots.forEach((s) => {
    items.push({
      id: `tour-${s.id}`,
      type: 'tourism',
      title: s.name,
      subtitle: `${s.category} · ${s.location}`,
      keywords: `${s.name} ${s.location} ${s.category} turismo destino`,
      route: '/(modules)/turismo',
      entityId: s.id,
    });
  });

  params.businesses.forEach((b) => {
    items.push({
      id: `biz-${b.id}`,
      type: 'business',
      title: b.name,
      subtitle: b.category,
      keywords: `${b.name} ${b.category} comercio negocio marketplace`,
      route: '/(modules)/marketplace',
      entityId: b.id,
    });
  });

  params.events.forEach((e) => {
    items.push({
      id: `ev-${e.id}`,
      type: 'event',
      title: e.title,
      subtitle: `${e.category} · ${e.location}`,
      keywords: `${e.title} ${e.location} ${e.category} evento festival`,
      route: '/(modules)/eventos',
      entityId: e.id,
    });
  });

  params.alerts.forEach((a) => {
    items.push({
      id: `alert-${a.id}`,
      type: 'alert',
      title: a.title,
      subtitle: `${a.location} · ${a.message}`,
      keywords: `${a.title} ${a.message} ${a.location} alerta seguridad`,
      route: '/(modules)/seguridad',
    });
  });

  params.activities.forEach((a) => {
    items.push({
      id: `act-${a.id}`,
      type: 'activity',
      title: a.title,
      subtitle: a.subtitle,
      keywords: `${a.title} ${a.subtitle} actividad reciente`,
    });
  });

  return items;
}
