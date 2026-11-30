import { describe, expect, it } from 'vitest';
import type { DailyForecast } from '../domain/weather';
import { createTemperatureChartData } from './temperatureChartData';

const days: DailyForecast[] = [
  {
    date: '2026-11-30',
    condition: 'clear',
    minimumTemperatureC: -1,
    maximumTemperatureC: 0,
    precipitationProbabilityPercent: 0,
  },
  {
    date: '2026-12-01',
    condition: 'rain',
    minimumTemperatureC: null,
    maximumTemperatureC: null,
    precipitationProbabilityPercent: null,
  },
  {
    date: '2026-12-02',
    condition: 'snow',
    minimumTemperatureC: -6,
    maximumTemperatureC: -2,
    precipitationProbabilityPercent: 35,
  },
];

describe('temperature chart data', () => {
  it('maps forecast days to Hungarian labels while preserving their domain data', () => {
    expect(createTemperatureChartData(days)).toEqual([
      {
        date: '2026-11-30',
        weekday: 'hétfő',
        weekdayShort: 'Hét',
        maximumTemperatureC: 0,
        minimumTemperatureC: -1,
        precipitationProbabilityPercent: 0,
        condition: 'clear',
      },
      {
        date: '2026-12-01',
        weekday: 'kedd',
        weekdayShort: 'Ked',
        maximumTemperatureC: null,
        minimumTemperatureC: null,
        precipitationProbabilityPercent: null,
        condition: 'rain',
      },
      {
        date: '2026-12-02',
        weekday: 'szerda',
        weekdayShort: 'Sze',
        maximumTemperatureC: -2,
        minimumTemperatureC: -6,
        precipitationProbabilityPercent: 35,
        condition: 'snow',
      },
    ]);
  });

  it('keeps one chart datum per available forecast day', () => {
    expect(createTemperatureChartData(days)).toHaveLength(days.length);
  });
});
