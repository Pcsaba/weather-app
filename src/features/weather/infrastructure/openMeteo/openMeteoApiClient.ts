import axios, { type AxiosRequestConfig } from 'axios';
import { WeatherProviderError } from '../../application/weatherProviderError';
import type { City } from '../../domain/weather';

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
): WeatherProviderError {
  if (axios.isCancel(error)) {
    return new WeatherProviderError(
      'aborted',
      'Weather request was cancelled.',
      { cause: error },
    );
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
      return new WeatherProviderError('timeout', 'Weather request timed out.', {
        cause: error,
      });
    }

    if (error.response !== undefined) {
      return new WeatherProviderError(
        'http',
        'Weather service returned an error response.',
        { statusCode: error.response.status, cause: error },
      );
    }

    return new WeatherProviderError(
      'network',
      'Weather service could not be reached.',
      { cause: error },
    );
  }

  return new WeatherProviderError(
    'network',
    'Weather service request failed.',
    { cause: error },
  );
}

export async function fetchGeocodingResponse(
  name: string,
  signal?: AbortSignal,
): Promise<unknown> {
  try {
    const response = await http.get<unknown>(GEOCODING_URL, {
      ...requestConfig(signal),
      params: { name, count: 10, language: 'hu', format: 'json' },
    });
    return response.data;
  } catch (error) {
    throw normalizeOpenMeteoRequestError(error);
  }
}

export async function fetchForecastResponse(
  city: Pick<City, 'latitude' | 'longitude'>,
  signal?: AbortSignal,
): Promise<unknown> {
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
    return response.data;
  } catch (error) {
    throw normalizeOpenMeteoRequestError(error);
  }
}
