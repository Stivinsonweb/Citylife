/** URLs verificadas (HTTP 200) para sliders y onboarding */
export const CHOCO_SLIDER_IMAGES = {
  pacific: 'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=1200&q=80&auto=format',
  beach: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&q=80&auto=format',
  whales: 'https://images.unsplash.com/photo-1559827260-dc66d52bef19?w=1200&q=80&auto=format',
  city: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?w=1200&q=80&auto=format',
  culture: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&q=80&auto=format',
  market: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=1200&q=80&auto=format',
  river: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=1200&q=80&auto=format',
} as const;

export const SLIDER_FALLBACK_URI = CHOCO_SLIDER_IMAGES.pacific;

export const ONBOARDING_IMAGE_URLS = [
  CHOCO_SLIDER_IMAGES.beach,
  CHOCO_SLIDER_IMAGES.pacific,
] as const;
