import { describe, expect, it } from 'vitest';
import { WeatherProviderError } from '../../application/weatherProviderError';
import { mapForecastResponse, mapGeocodingResponse } from './openMeteoMapping';
import {
  forecastResponseSchema,
  geocodingResponseSchema,
} from './openMeteoSchemas';

const validForecast = {
  timezone: 'Europe/Budapest',
  current_units: { temperature_2m: '°C' },
  daily_units: {
    temperature_2m_min: '°C',
    temperature_2m_max: '°C',
    precipitation_probability_max: '%',
  },
  current: {
    time: '2026-11-30T09:00',
    temperature_2m: 0,
    weather_code: 2,
    is_day: 1,
  },
  daily: {
    time: [
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ],
    weather_code: [0, 1, 2, 3, 45, 61, 999],
    temperature_2m_min: [-2, -1, 0, 1, 2, 3, 4],
    temperature_2m_max: [0, 1, 2, 3, 4, 5, 6],
    precipitation_probability_max: [0, 10, 20, 30, 40, 50, 100],
  },
  unrelated_future_field: true,
};

describe('Open-Meteo mapping', () => {
  it('maps valid geocoding data and tolerates unrelated provider fields', () => {
    const dto = geocodingResponseSchema.parse({
      results: [
        {
          id: 1,
          name: 'Budapest',
          latitude: 47.5,
          longitude: 19.04,
          country: 'Magyarország',
          admin1: 'Budapest',
          timezone: 'Europe/Budapest',
          population: 1_700_000,
        },
      ],
      extra: 'ignored',
    });

    expect(mapGeocodingResponse(dto)).toEqual([
      {
        id: 1,
        name: 'Budapest',
        latitude: 47.5,
        longitude: 19.04,
        country: 'Magyarország',
        admin1: 'Budapest',
        timezone: 'Europe/Budapest',
      },
    ]);
  });

  it('maps absent geocoding results to an empty list', () => {
    expect(mapGeocodingResponse(geocodingResponseSchema.parse({}))).toEqual([]);
  });

  it('maps seven aligned days, preserving zero, negative, null, and unknown values', () => {
    const dto = forecastResponseSchema.parse({
      ...validForecast,
      current: {
        ...validForecast.current,
        temperature_2m: 0,
        weather_code: null,
        is_day: null,
      },
      daily: {
        ...validForecast.daily,
        temperature_2m_min: [null, -1, 0, 1, 2, 3, 4],
        temperature_2m_max: [null, 1, 2, 3, 4, 5, 6],
        precipitation_probability_max: [null, 10, 20, 30, 40, 50, 100],
      },
    });
    const result = mapForecastResponse(dto);

    expect(result.timezone).toBe('Europe/Budapest');
    expect(result.current).toEqual({
      temperatureC: 0,
      condition: 'unknown',
      isDay: null,
      localTime: '2026-11-30T09:00',
    });
    expect(result.days).toHaveLength(7);
    expect(result.days[0]).toEqual({
      date: '2026-11-30',
      condition: 'clear',
      minimumTemperatureC: null,
      maximumTemperatureC: null,
      precipitationProbabilityPercent: null,
    });
    expect(result.days[1]?.minimumTemperatureC).toBe(-1);
    expect(result.days[6]?.condition).toBe('unknown');
  });

  it('rejects an invalid coordinate before it can become a city', () => {
    expect(() =>
      geocodingResponseSchema.parse({
        results: [{ id: 1, name: 'Bad', latitude: 95, longitude: 20 }],
      }),
    ).toThrow();
  });

  it('rejects misaligned arrays, invalid bounds, dates, units, and probabilities', () => {
    const dto = forecastResponseSchema.parse(validForecast);
    expect(() =>
      mapForecastResponse({
        ...dto,
        daily: { ...dto.daily, time: dto.daily.time.slice(1) },
      }),
    ).toThrow(WeatherProviderError);
    expect(() =>
      mapForecastResponse({
        ...dto,
        daily: {
          ...dto.daily,
          time: ['2026-11-30', '2026-12-02', ...dto.daily.time.slice(2)],
        },
      }),
    ).toThrow(WeatherProviderError);
    expect(() =>
      mapForecastResponse({
        ...dto,
        daily: {
          ...dto.daily,
          time: ['2023-02-29', ...dto.daily.time.slice(1)],
        },
      }),
    ).toThrow(WeatherProviderError);
    expect(() =>
      mapForecastResponse({
        ...dto,
        daily: {
          ...dto.daily,
          temperature_2m_min: [2, ...dto.daily.temperature_2m_min.slice(1)],
        },
      }),
    ).toThrow(WeatherProviderError);
    expect(() =>
      mapForecastResponse({
        ...dto,
        daily: {
          ...dto.daily,
          precipitation_probability_max: [
            101,
            ...dto.daily.precipitation_probability_max.slice(1),
          ],
        },
      }),
    ).toThrow(WeatherProviderError);
    expect(() =>
      mapForecastResponse({
        ...dto,
        current_units: { temperature_2m: '°F' },
      }),
    ).toThrow(WeatherProviderError);
  });
});
