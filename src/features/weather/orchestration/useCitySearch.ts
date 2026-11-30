import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { City } from '../domain/weather';
import type { CitySearchProvider } from '../application/ports/citySearchProvider';
import { citySearchQueryOptions } from './weatherQueryOptions';
import { weatherQueryPolicy } from './weatherQueryKeys';

export function useCitySearch(
  provider: CitySearchProvider,
  searchTerm: string,
  language = 'hu',
) {
  const normalizedQuery = searchTerm.trim();
  const [debouncedQuery, setDebouncedQuery] = useState(normalizedQuery);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedQuery(normalizedQuery),
      weatherQueryPolicy.searchDebounceMs,
    );

    return () => window.clearTimeout(timeout);
  }, [normalizedQuery]);

  const isDebouncing = normalizedQuery !== debouncedQuery;
  const query = useQuery({
    ...citySearchQueryOptions(provider, debouncedQuery, language),
    enabled:
      !isDebouncing &&
      normalizedQuery.length >= weatherQueryPolicy.minimumSearchLength,
  });

  const cities: City[] =
    isDebouncing ||
    normalizedQuery.length < weatherQueryPolicy.minimumSearchLength
      ? []
      : (query.data ?? []);

  return {
    ...query,
    cities,
    normalizedQuery,
    isDebouncing,
    isBelowSearchThreshold:
      normalizedQuery.length < weatherQueryPolicy.minimumSearchLength,
  };
}
