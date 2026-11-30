import { useQuery } from '@tanstack/react-query';
import type { City } from '../domain/weather';
import type { ForecastProvider } from '../application/ports/forecastProvider';
import { forecastQueryOptions } from './weatherQueryOptions';

export function useWeatherForecast(
  provider: ForecastProvider,
  city: City | null,
) {
  return useQuery(forecastQueryOptions(provider, city));
}
