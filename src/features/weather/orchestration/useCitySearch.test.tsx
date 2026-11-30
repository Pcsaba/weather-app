import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { City } from '../domain/weather';
import type { CitySearchProvider } from '../application/ports/citySearchProvider';
import { WeatherProviderError } from '../application/weatherProviderError';
import { weatherQueryKeys, weatherQueryPolicy } from './weatherQueryKeys';
import { useCitySearch } from './useCitySearch';

const budapest: City = {
  id: 1,
  name: 'Budapest',
  country: 'Magyarország',
  admin1: null,
  latitude: 47.5,
  longitude: 19.04,
};

function renderSearchHook(
  provider: CitySearchProvider,
  queryClient: QueryClient,
  initialSearchTerm = '',
) {
  function wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  return renderHook(
    ({ searchTerm }: { searchTerm: string }) =>
      useCitySearch(provider, searchTerm),
    { initialProps: { searchTerm: initialSearchTerm }, wrapper },
  );
}

describe('useCitySearch', () => {
  it('does not request short input, hides old matches immediately, and aborts superseded searches', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const signals: AbortSignal[] = [];
    const searchCities = vi.fn((query: string, signal?: AbortSignal) => {
      if (signal) signals.push(signal);
      if (query === 'bu') {
        return Promise.resolve([budapest]);
      }

      return new Promise<City[]>(() => undefined);
    });
    const { result, rerender } = renderSearchHook(
      { searchCities },
      queryClient,
    );

    try {
      rerender({ searchTerm: 'b' });
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      expect(searchCities).not.toHaveBeenCalled();

      rerender({ searchTerm: 'bu' });
      expect(result.current.cities).toEqual([]);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      expect(searchCities).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(result.current.cities).toEqual([budapest]));

      rerender({ searchTerm: 'de' });
      expect(result.current.cities).toEqual([]);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      expect(searchCities).toHaveBeenCalledTimes(2);

      rerender({ searchTerm: 'debrecen' });
      expect(result.current.cities).toEqual([]);
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      expect(searchCities).toHaveBeenCalledTimes(3);
      expect(signals[1]?.aborted).toBe(true);
      expect(searchCities).toHaveBeenLastCalledWith(
        'debrecen',
        expect.any(AbortSignal),
      );
    } finally {
      queryClient.clear();
    }
  });

  it('exposes empty and failed search states without retrying invalid responses', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const searchCities = vi.fn((query: string) => {
      if (query === 'zz') return Promise.resolve([]);
      return Promise.reject(
        new WeatherProviderError('invalid-response', 'Invalid search response'),
      );
    });
    const { result, rerender } = renderSearchHook(
      { searchCities },
      queryClient,
    );

    try {
      rerender({ searchTerm: 'zz' });
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      expect(result.current.cities).toEqual([]);

      rerender({ searchTerm: 'xx' });
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.cities).toEqual([]);
      expect(searchCities).toHaveBeenCalledTimes(2);
    } finally {
      queryClient.clear();
    }
  });

  it('reuses fresh search cache and refetches it after the freshness window', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const searchKey = weatherQueryKeys.citySearch('bu');
    queryClient.setQueryData(searchKey, [budapest]);
    const searchedCity = { ...budapest, name: 'Új Budapest' };
    const searchCities = vi.fn(() => Promise.resolve([searchedCity]));

    try {
      const freshSearch = renderSearchHook({ searchCities }, queryClient, 'bu');
      expect(freshSearch.result.current.cities).toEqual([budapest]);
      expect(searchCities).not.toHaveBeenCalled();
      freshSearch.unmount();

      queryClient.setQueryData(searchKey, [budapest], {
        updatedAt: Date.now() - weatherQueryPolicy.searchStaleTimeMs - 1,
      });
      const staleSearch = renderSearchHook({ searchCities }, queryClient, 'bu');
      await waitFor(() =>
        expect(staleSearch.result.current.cities).toEqual([searchedCity]),
      );
      expect(searchCities).toHaveBeenCalledTimes(1);
    } finally {
      queryClient.clear();
    }
  });
});
