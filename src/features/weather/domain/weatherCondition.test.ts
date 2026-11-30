import { describe, expect, it } from 'vitest';
import { normalizeWeatherCode } from './weatherCondition';
import type { WeatherCondition } from './weather';

const weatherCodeCases: Array<[number | null, WeatherCondition]> = [
  [0, 'clear'],
  [1, 'mainly-clear'],
  [2, 'partly-cloudy'],
  [3, 'overcast'],
  [45, 'fog'],
  [55, 'drizzle'],
  [57, 'freezing-drizzle'],
  [65, 'rain'],
  [67, 'freezing-rain'],
  [75, 'snow'],
  [82, 'showers'],
  [99, 'thunderstorm'],
  [17, 'unknown'],
  [null, 'unknown'],
];

describe('normalizeWeatherCode', () => {
  it.each(weatherCodeCases)('maps WMO code %s to %s', (code, condition) => {
    expect(normalizeWeatherCode(code)).toBe(condition);
  });
});
