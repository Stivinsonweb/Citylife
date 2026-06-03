import { getActiveRegion } from '@/store/locationStore';
import { formatColombianClock } from '@/utils/colombianTime';

export interface WeatherInfo {
  temperature: number;
  description: string;
  icon: 'sun' | 'cloud' | 'rain' | 'storm';
}

export interface WeatherForecast {
  city: string;
  time: string;
  temperature: number;
  description: string;
  icon: WeatherInfo['icon'];
  rainTodayPct: number;
  rainTomorrowPct: number;
  rainAlert: string;
  humidity?: number;
}

const WEATHER_LABELS: Record<number, { description: string; icon: WeatherInfo['icon'] }> = {
  0: { description: 'Despejado', icon: 'sun' },
  1: { description: 'Mayormente despejado', icon: 'sun' },
  2: { description: 'Parcialmente nublado', icon: 'cloud' },
  3: { description: 'Nublado', icon: 'cloud' },
  45: { description: 'Neblina', icon: 'cloud' },
  48: { description: 'Neblina', icon: 'cloud' },
  51: { description: 'Llovizna', icon: 'rain' },
  53: { description: 'Llovizna', icon: 'rain' },
  61: { description: 'Lluvia', icon: 'rain' },
  63: { description: 'Lluvia moderada', icon: 'rain' },
  65: { description: 'Lluvia fuerte', icon: 'rain' },
  80: { description: 'Chubascos', icon: 'rain' },
  81: { description: 'Chubascos fuertes', icon: 'rain' },
  95: { description: 'Tormenta', icon: 'storm' },
  96: { description: 'Tormenta', icon: 'storm' },
};

function mapWeatherCode(code: number): WeatherInfo['icon'] {
  if (WEATHER_LABELS[code]) return WEATHER_LABELS[code].icon;
  if (code >= 61 && code <= 67) return 'rain';
  if (code >= 80 && code <= 82) return 'rain';
  if (code >= 95) return 'storm';
  return 'cloud';
}

function mapWeatherDescription(code: number): string {
  if (WEATHER_LABELS[code]) return WEATHER_LABELS[code].description;
  if (code >= 61 && code <= 67) return 'Lluvia';
  if (code >= 80 && code <= 82) return 'Chubascos';
  return 'Variable';
}

function formatClock(_timezone?: string): string {
  return formatColombianClock(new Date(), true);
}

function buildRainAlert(today: number, tomorrow: number): string {
  if (today >= 70) return 'Alta probabilidad de lluvia hoy — lleva paraguas';
  if (today >= 45) return 'Posible lluvia hoy';
  if (tomorrow >= 60) return 'Lluvia probable mañana';
  if (today >= 25) return 'Lluvia ocasional';
  return 'Poco probable lluvia hoy';
}

export const weatherService = {
  getClock(_timezone?: string): string {
    return formatColombianClock(new Date(), true);
  },

  async getForecast(city?: string, lat?: number, lng?: number): Promise<WeatherForecast> {
    const region = getActiveRegion();
    const latitude = lat ?? region.latitude;
    const longitude = lng ?? region.longitude;
    const timezone = region.timezone;
    const displayCity = city ?? region.city;

    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,weather_code` +
        `&daily=weather_code,precipitation_probability_max` +
        `&timezone=${encodeURIComponent(timezone)}&forecast_days=2`;

      const response = await fetch(url);
      if (!response.ok) throw new Error('weather fetch failed');

      const data = await response.json();
      const code = data.current?.weather_code ?? 3;
      const temperature = Math.round(data.current?.temperature_2m ?? 28);
      const rainTodayPct = Math.round(data.daily?.precipitation_probability_max?.[0] ?? 0);
      const rainTomorrowPct = Math.round(data.daily?.precipitation_probability_max?.[1] ?? 0);

      return {
        city: displayCity,
        time: formatClock(timezone),
        temperature,
        description: mapWeatherDescription(code),
        icon: mapWeatherCode(code),
        rainTodayPct,
        rainTomorrowPct,
        rainAlert: buildRainAlert(rainTodayPct, rainTomorrowPct),
        humidity: data.current?.relative_humidity_2m,
      };
    } catch {
      return {
        city: displayCity,
        time: formatClock(timezone),
        temperature: 28,
        description: 'Parcialmente nublado',
        icon: 'cloud',
        rainTodayPct: 40,
        rainTomorrowPct: 35,
        rainAlert: 'Predicción no disponible',
      };
    }
  },

  /** @deprecated use getForecast */
  async getCurrent(city?: string): Promise<WeatherForecast> {
    return this.getForecast(city);
  },
};
