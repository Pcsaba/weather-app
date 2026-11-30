import type { WeatherCondition } from './weather';

export function normalizeWeatherCode(code: number | null): WeatherCondition {
  if (code === null) return 'unknown';

  if (code === 0) return 'clear';
  if (code === 1) return 'mainly-clear';
  if (code === 2) return 'partly-cloudy';
  if (code === 3) return 'overcast';
  if (code === 45 || code === 48) return 'fog';
  if (code === 51 || code === 53 || code === 55) return 'drizzle';
  if (code === 56 || code === 57) return 'freezing-drizzle';
  if (code === 61 || code === 63 || code === 65) return 'rain';
  if (code === 66 || code === 67) return 'freezing-rain';
  if (code === 71 || code === 73 || code === 75 || code === 77) return 'snow';
  if (code === 80 || code === 81 || code === 82 || code === 85 || code === 86) {
    return 'showers';
  }
  if (code === 95 || code === 96 || code === 99) return 'thunderstorm';

  return 'unknown';
}
