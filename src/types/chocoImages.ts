export type ChocoImageCategory = 'tourism' | 'commerce' | 'choco' | 'posts';

export interface ChocoImage {
  id: string;
  url: string;
  title: string;
  category: ChocoImageCategory;
  source: 'wikimedia' | 'wikipedia' | 'fallback';
  latitude?: number;
  longitude?: number;
  mapCategory?: 'tourism' | 'commerce' | 'event' | 'mobility' | 'security';
}

export interface ChocoImageSlide {
  id: string;
  url: string;
  title: string;
  subtitle?: string;
  latitude?: number;
  longitude?: number;
  mapCategory?: ChocoImage['mapCategory'];
}

export interface PresetAvatar {
  id: string;
  label: string;
  uri: string;
}
