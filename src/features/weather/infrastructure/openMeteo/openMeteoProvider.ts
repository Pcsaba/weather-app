import { WeatherProviderError } from '../../application/weatherProviderError';
import type { City, WeatherForecast } from '../../domain/weather';
import { mapForecastResponse, mapGeocodingResponse } from './openMeteoMapping';
import {
  fetchForecastResponse,
  fetchGeocodingResponse,
} from './openMeteoApiClient';
import {
  forecastResponseSchema,
  geocodingResponseSchema,
} from './openMeteoSchemas';
import type { CitySearchProvider } from '../../application/ports/citySearchProvider';
import type { ForecastProvider } from '../../application/ports/forecastProvider';

function parseResponse<T>(
  schema: { parse: (value: unknown) => T },
  value: unknown,
): T {
  try {
    return schema.parse(value);
  } catch (error) {
    throw new WeatherProviderError(
      'invalid-response',
      'Weather service returned invalid data.',
      { cause: error },
    );
  }
}

export async function searchCities(
  query: string,
  signal?: AbortSignal,
): Promise<City[]> {
  const name = query.trim();
  if (name.length < 2) {
    throw new WeatherProviderError(
      'invalid-input',
      'Enter at least two characters to search.',
    );
  }

  const response = await fetchGeocodingResponse(name, signal);
  const dto = parseResponse(geocodingResponseSchema, response);
  return mapGeocodingResponse(dto);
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
    throw new WeatherProviderError(
      'invalid-input',
      'City coordinates are invalid.',
    );
  }

  const response = await fetchForecastResponse(city, signal);
  const dto = parseResponse(forecastResponseSchema, response);
  return mapForecastResponse(dto);
}

export const openMeteoProvider = {
  searchCities,
  getWeatherForecast,
} satisfies CitySearchProvider & ForecastProvider;
