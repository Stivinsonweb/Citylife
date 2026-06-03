declare global {
  interface Window {
    L?: typeof import('leaflet');
  }
}

const LEAFLET_VERSION = '1.9.4';
const LEAFLET_CSS_ID = 'citylife-leaflet-css';
const LEAFLET_SCRIPT_ID = 'citylife-leaflet-script';

let loadPromise: Promise<typeof import('leaflet')> | null = null;

export function loadLeaflet(): Promise<typeof import('leaflet')> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Leaflet is only available on web'));
  }

  if (window.L) {
    return Promise.resolve(window.L);
  }

  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    if (!document.getElementById(LEAFLET_CSS_ID)) {
      const link = document.createElement('link');
      link.id = LEAFLET_CSS_ID;
      link.rel = 'stylesheet';
      link.href = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.css`;
      document.head.appendChild(link);
    }

    const existingScript = document.getElementById(LEAFLET_SCRIPT_ID) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => {
        if (window.L) resolve(window.L);
        else reject(new Error('Leaflet failed to load'));
      });
      existingScript.addEventListener('error', () => reject(new Error('Leaflet script error')));
      return;
    }

    const script = document.createElement('script');
    script.id = LEAFLET_SCRIPT_ID;
    script.src = `https://unpkg.com/leaflet@${LEAFLET_VERSION}/dist/leaflet.js`;
    script.async = true;
    script.onload = () => {
      if (window.L) resolve(window.L);
      else reject(new Error('Leaflet failed to load'));
    };
    script.onerror = () => reject(new Error('Leaflet script error'));
    document.head.appendChild(script);
  });

  return loadPromise;
}

export type LeafletModule = typeof import('leaflet');
