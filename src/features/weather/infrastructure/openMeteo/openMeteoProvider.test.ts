// @vitest-environment node

import { delay, http, HttpResponse } from 'msw';
import { AxiosError } from 'axios';
import { afterEach, describe, expect, it } from 'vitest';
import { WeatherProviderError } from '../../application/weatherProviderError';
import { server } from '../../../../test/server';
import { normalizeOpenMeteoRequestError } from './openMeteoApiClient';
import { openMeteoProvider } from './openMeteoProvider';

const forecastPayload = {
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
    weather_code: 0,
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
    weather_code: [0, 1, 2, 3, 45, 61, 95],
    temperature_2m_min: [-1, -2, -2, -1, 0, 1, 2],
    temperature_2m_max: [3, 2, 2, 4, 5, 6, 7],
    precipitation_probability_max: [0, 10, 20, 30, 40, 50, 60],
  },
};

describe('Open-Meteo HTTP adapters', () => {
  afterEach(() => {
    server.resetHandlers();
  });

  it('sends the configured geocoding parameters and returns mapped cities', async () => {
    server.use(
      http.get(
        'https://geocoding-api.open-meteo.com/v1/search',
        ({ request }) => {
          const url = new URL(request.url);
          expect(url.searchParams.get('name')).toBe('Szeged');
          expect(url.searchParams.get('count')).toBe('10');
          expect(url.searchParams.get('language')).toBe('hu');
          expect(url.searchParams.get('format')).toBe('json');

          return HttpResponse.json({
            results: [
              {
                id: 719739,
                name: 'Szeged',
                latitude: 46.253,
                longitude: 20.141,
                country: 'Magyarország',
                admin1: 'Csongrád-Csanád',
              },
            ],
          });
        },
      ),
    );

    await expect(openMeteoProvider.searchCities('  Szeged  ')).resolves.toEqual(
      [
        {
          id: 719739,
          name: 'Szeged',
          latitude: 46.253,
          longitude: 20.141,
          country: 'Magyarország',
          admin1: 'Csongrád-Csanád',
        },
      ],
    );
  });

  it('returns an empty list when there are no geocoding matches', async () => {
    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', () =>
        HttpResponse.json({}),
      ),
    );

    await expect(openMeteoProvider.searchCities('Nowhere')).resolves.toEqual(
      [],
    );
  });

  it('sends the configured forecast parameters and maps the response', async () => {
    server.use(
      http.get('https://api.open-meteo.com/v1/forecast', ({ request }) => {
        const url = new URL(request.url);
        expect(url.searchParams.get('latitude')).toBe('47.5');
        expect(url.searchParams.get('longitude')).toBe('19.04');
        expect(url.searchParams.get('current')).toBe(
          'temperature_2m,weather_code,is_day',
        );
        expect(url.searchParams.get('daily')).toBe(
          'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max',
        );
        expect(url.searchParams.get('forecast_days')).toBe('7');
        expect(url.searchParams.get('timezone')).toBe('auto');
        expect(url.searchParams.get('temperature_unit')).toBe('celsius');

        return HttpResponse.json(forecastPayload);
      }),
    );

    const result = await openMeteoProvider.getWeatherForecast({
      latitude: 47.5,
      longitude: 19.04,
    });
    expect(result).toMatchObject({
      timezone: 'Europe/Budapest',
      current: { temperatureC: 0, condition: 'clear', isDay: true },
    });
    expect(result.days).toHaveLength(7);
    expect(result.days[0]).toMatchObject({
      date: '2026-11-30',
      minimumTemperatureC: -1,
      maximumTemperatureC: 3,
    });
  });

  it('rejects too-short searches and invalid coordinates without a request', async () => {
    await expect(openMeteoProvider.searchCities(' a ')).rejects.toMatchObject({
      kind: 'invalid-input',
    });
    await expect(
      openMeteoProvider.getWeatherForecast({ latitude: 91, longitude: 0 }),
    ).rejects.toMatchObject({
      kind: 'invalid-input',
    });
  });

  it('normalizes HTTP, network, malformed-payload, and cancellation failures', async () => {
    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', () =>
        HttpResponse.json(
          { error: true, reason: 'Unavailable' },
          { status: 503 },
        ),
      ),
    );
    await expect(
      openMeteoProvider.searchCities('Debrecen'),
    ).rejects.toMatchObject({
      kind: 'http',
      statusCode: 503,
    });

    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', () =>
        HttpResponse.error(),
      ),
    );
    await expect(
      openMeteoProvider.searchCities('Debrecen'),
    ).rejects.toBeInstanceOf(WeatherProviderError);
    await expect(
      openMeteoProvider.searchCities('Debrecen'),
    ).rejects.toMatchObject({
      kind: 'network',
    });

    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', () =>
        HttpResponse.json({ results: [{ id: 'not-a-number' }] }),
      ),
    );
    await expect(
      openMeteoProvider.searchCities('Debrecen'),
    ).rejects.toMatchObject({ kind: 'invalid-response' });

    const controller = new AbortController();
    controller.abort();
    await expect(
      openMeteoProvider.searchCities('Debrecen', controller.signal),
    ).rejects.toMatchObject({
      kind: 'aborted',
    });
  });

  it('aborts an in-flight request when its signal is cancelled', async () => {
    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', async () => {
        await delay(100);
        return HttpResponse.json({ results: [] });
      }),
    );

    const controller = new AbortController();
    const request = openMeteoProvider.searchCities('Pécs', controller.signal);
    controller.abort();

    await expect(request).rejects.toMatchObject({ kind: 'aborted' });
  });

  it('normalizes Axios timeout failures for bounded retry decisions', () => {
    const error = new AxiosError('timeout', 'ETIMEDOUT');

    expect(normalizeOpenMeteoRequestError(error)).toMatchObject({
      kind: 'timeout',
    });
  });

  it('exposes operations through the application provider contracts', async () => {
    server.use(
      http.get('https://geocoding-api.open-meteo.com/v1/search', () =>
        HttpResponse.json({ results: [] }),
      ),
    );

    await expect(openMeteoProvider.searchCities('Miskolc')).resolves.toEqual(
      [],
    );
  });
});
