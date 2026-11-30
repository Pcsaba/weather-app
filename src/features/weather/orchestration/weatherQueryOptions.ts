import type { QueryFunctionContext } from '@tanstack/react-query';
import type { City } from '../domain/weather';
import type { CitySearchProvider } from '../application/ports/citySearchProvider';
import type { ForecastProvider } from '../application/ports/forecastProvider';
import { WeatherProviderError } from '../application/weatherProviderError';
import { weatherQueryKeys, weatherQueryPolicy } from './weatherQueryKeys';

type CitySearchKey = ReturnType<typeof weatherQueryKeys.citySearch>;
type ForecastKey = ReturnType<typeof weatherQueryKeys.forecast>;

function shouldRetryWeatherRequest(
  failureCount: number,
  error: Error,
): boolean {
  if (failureCount >= 1 || !(error instanceof WeatherProviderError)) {
    return false;
  }

  return (
    error.kind === 'network' ||
    error.kind === 'timeout' ||
    (error.kind === 'http' &&
      error.statusCode !== null &&
      error.statusCode >= 500)
  );
}

export function citySearchQueryOptions(
  provider: CitySearchProvider,
  query: string,
  language = 'hu',
) {
  const queryKey = weatherQueryKeys.citySearch(query, language);

  return {
    queryKey,
    queryFn: ({ signal }: QueryFunctionContext<CitySearchKey>) =>
      provider.searchCities(query, signal),
    staleTime: weatherQueryPolicy.searchStaleTimeMs,
    gcTime: weatherQueryPolicy.gcTimeMs,
    retry: shouldRetryWeatherRequest,
    enabled: query.trim().length >= weatherQueryPolicy.minimumSearchLength,
  } as const;
}

export function forecastQueryOptions(
  provider: ForecastProvider,
  city: City | null,
) {
  const queryKey = weatherQueryKeys.forecast(
    city?.latitude ?? null,
    city?.longitude ?? null,
  );

  return {
    queryKey,
    queryFn: ({ signal }: QueryFunctionContext<ForecastKey>) => {
      if (!city) {
        throw new WeatherProviderError(
          'invalid-input',
          'A selected city is required to load a forecast.',
        );
      }

      return provider.getWeatherForecast(
        { latitude: city.latitude, longitude: city.longitude },
        signal,
      );
    },
    staleTime: weatherQueryPolicy.forecastStaleTimeMs,
    gcTime: weatherQueryPolicy.gcTimeMs,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryWeatherRequest,
    enabled: city !== null,
  } as const;
}
