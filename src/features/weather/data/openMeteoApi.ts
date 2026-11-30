import axios, { type AxiosRequestConfig } from 'axios';
import { z } from 'zod';
import { WeatherDataError } from '../domain/weatherError';
import type { City, WeatherForecast } from '../domain/weather';
import { mapForecastResponse, mapGeocodingResponse } from './openMeteoMapping';
import {
  forecastResponseSchema,
  geocodingResponseSchema,
} from './openMeteoSchemas';

const REQUEST_TIMEOUT_MS = 10_000;
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

const http = axios.create({
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
  transitional: { clarifyTimeoutError: true },
});

function requestConfig(signal?: AbortSignal): AxiosRequestConfig {
  return signal === undefined ? {} : { signal };
}

export function normalizeOpenMeteoRequestError(
  error: unknown,
): WeatherDataError {
  if (axios.isCancel(error)) {
    return new WeatherDataError('aborted', 'Weather request was cancelled.', {
      cause: error,
    });
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      return new WeatherDataError('timeout', 'Weather request timed out.', {
        cause: error,
      });
    }

    if (error.response !== undefined) {
      return new WeatherDataError(
        'http',
        'Weather service returned an error response.',
        {
          statusCode: error.response.status,
          cause: error,
        },
      );
    }

    return new WeatherDataError(
      'network',
      'Weather service could not be reached.',
      {
        cause: error,
      },
    );
  }

  return new WeatherDataError('network', 'Weather service request failed.', {
    cause: error,
  });
}

function parseResponse<T>(schema: z.ZodType<T>, value: unknown): T {
  try {
    return schema.parse(value);
  } catch (error) {
    throw new WeatherDataError(
      'invalid-response',
      'Weather service returned invalid data.',
      {
        cause: error,
      },
    );
  }
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<City[]> {
  const name = query.trim();
  if (name.length < 2) {
    throw new WeatherDataError(
      'invalid-input',
      'Enter at least two characters to search.',
    );
  }

  try {
    const response = await http.get<unknown>(GEOCODING_URL, {
      ...requestConfig(signal),
      params: { name, count: 10, language: 'hu', format: 'json' },
    });
    const dto = parseResponse(geocodingResponseSchema, response.data);
    return mapGeocodingResponse(dto);
  } catch (error) {
    if (error instanceof WeatherDataError) throw error;
    throw normalizeOpenMeteoRequestError(error);
  }
}

export async function getWeatherForecast(
  city: Pick<City, 'latitude' | 'longitude'>,
  signal?: AbortSignal,
): Promise<WeatherForecast> {
  if (
    !Number.isFinite(city.latitude) ||
    city.latitude < -90 ||
    city.latitude > 90 ||
    !Number.isFinite(city.longitude) ||
    city.longitude < -180 ||
    city.longitude > 180
  ) {
    throw new WeatherDataError(
      'invalid-input',
      'City coordinates are invalid.',
    );
  }

  try {
    const response = await http.get<unknown>(FORECAST_URL, {
      ...requestConfig(signal),
      params: {
        latitude: city.latitude,
        longitude: city.longitude,
        current: 'temperature_2m,weather_code,is_day',
        daily:
          'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max',
        forecast_days: 7,
        timezone: 'auto',
        temperature_unit: 'celsius',
      },
    });
    const dto = parseResponse(forecastResponseSchema, response.data);
    return mapForecastResponse(dto);
  } catch (error) {
    if (error instanceof WeatherDataError) throw error;
    throw normalizeOpenMeteoRequestError(error);
  }
}
