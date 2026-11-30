import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { City, WeatherForecast } from '../domain/weather';
import { WeatherProviderError } from '../application/weatherProviderError';
import { weatherQueryKeys, weatherQueryPolicy } from './weatherQueryKeys';
import { useWeatherForecast } from './useWeatherForecast';

const budapest: City = {
  id: 1,
  name: 'Budapest',
  country: 'Magyarország',
  admin1: null,
  latitude: 47.5,
  longitude: 19.04,
};

const debrecen: City = {
  id: 2,
  name: 'Debrecen',
  country: 'Magyarország',
  admin1: null,
  latitude: 47.53,
  longitude: 21.63,
};

function makeForecast(temperatureC: number): WeatherForecast {
  return {
    timezone: 'Europe/Budapest',
    current: {
      temperatureC,
      condition: 'clear',
      isDay: true,
      localTime: '2026-11-30T12:00',
    },
    days: [],
  };
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, retryDelay: 0, gcTime: Infinity },
    },
  });
}

function makeWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  };
}

describe('useWeatherForecast', () => {
  it('reuses fresh cache, refetches stale data, and retains data after refresh failure', async () => {
    const queryClient = makeQueryClient();
    const forecastKey = weatherQueryKeys.forecast(
      budapest.latitude,
      budapest.longitude,
    );
    queryClient.setQueryData(forecastKey, makeForecast(18));
    const getWeatherForecast = vi
      .fn()
      .mockRejectedValueOnce(
        new WeatherProviderError('http', 'Service unavailable', {
          statusCode: 503,
        }),
      )
      .mockRejectedValueOnce(
        new WeatherProviderError('http', 'Service unavailable', {
          statusCode: 503,
        }),
      );
    const wrapper = makeWrapper(queryClient);

    try {
      const freshCache = renderHook(
        () => useWeatherForecast({ getWeatherForecast }, budapest),
        { wrapper },
      );
      expect(freshCache.result.current.data).toEqual(makeForecast(18));
      freshCache.unmount();

      queryClient.setQueryData(forecastKey, makeForecast(18), {
        updatedAt: Date.now() - weatherQueryPolicy.forecastStaleTimeMs - 1,
      });
      const staleCache = renderHook(
        () => useWeatherForecast({ getWeatherForecast }, budapest),
        { wrapper },
      );
      expect(getWeatherForecast).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(staleCache.result.current.isRefetchError).toBe(true),
      );
      expect(staleCache.result.current.data).toEqual(makeForecast(18));
      expect(getWeatherForecast).toHaveBeenCalledTimes(2);
    } finally {
      queryClient.clear();
    }
  });

  it('retries one transient failure, but does not retry ordinary HTTP errors', async () => {
    const queryClient = makeQueryClient();
    const transientProvider = {
      getWeatherForecast: vi
        .fn()
        .mockRejectedValueOnce(new WeatherProviderError('network', 'Offline'))
        .mockResolvedValue(makeForecast(18)),
    };
    const transient = renderHook(
      () => useWeatherForecast(transientProvider, budapest),
      { wrapper: makeWrapper(queryClient) },
    );

    await waitFor(() =>
      expect(transient.result.current.data).toEqual(makeForecast(18)),
    );
    expect(transientProvider.getWeatherForecast).toHaveBeenCalledTimes(2);
    transient.unmount();

    const clientErrorProvider = {
      getWeatherForecast: vi.fn(() =>
        Promise.reject(
          new WeatherProviderError('http', 'Bad request', {
            statusCode: 400,
          }),
        ),
      ),
    };
    const clientError = renderHook(
      () => useWeatherForecast(clientErrorProvider, debrecen),
      { wrapper: makeWrapper(queryClient) },
    );

    await waitFor(() => expect(clientError.result.current.isError).toBe(true));
    expect(clientErrorProvider.getWeatherForecast).toHaveBeenCalledTimes(1);
    clientError.unmount();
    queryClient.clear();
  });

  it('does not start without a city and cancels the previous city when selection changes', async () => {
    const queryClient = makeQueryClient();
    let firstSignal: AbortSignal | undefined;
    const getWeatherForecast = vi.fn(
      (city: Pick<City, 'latitude' | 'longitude'>, signal?: AbortSignal) => {
        if (city.latitude === budapest.latitude) {
          firstSignal = signal;
          return new Promise<WeatherForecast>(() => undefined);
        }

        return Promise.resolve(makeForecast(13));
      },
    );
    const wrapper = makeWrapper(queryClient);
    const initialProps: { city: City | null } = { city: null };
    const { result, rerender } = renderHook(
      ({ city }: { city: City | null }) =>
        useWeatherForecast({ getWeatherForecast }, city),
      { initialProps, wrapper },
    );

    expect(getWeatherForecast).not.toHaveBeenCalled();
    rerender({ city: budapest });
    await waitFor(() => expect(getWeatherForecast).toHaveBeenCalledTimes(1));
    rerender({ city: debrecen });
    expect(result.current.data).toBeUndefined();
    await waitFor(() => expect(result.current.data).toEqual(makeForecast(13)));
    expect(firstSignal?.aborted).toBe(true);
    expect(result.current.data).toEqual(makeForecast(13));
    queryClient.clear();
  });

  it('keeps cache isolated between QueryClient instances', async () => {
    const firstClient = makeQueryClient();
    const secondClient = makeQueryClient();
    const getWeatherForecast = vi.fn(() => Promise.resolve(makeForecast(18)));
    const first = renderHook(
      () => useWeatherForecast({ getWeatherForecast }, budapest),
      { wrapper: makeWrapper(firstClient) },
    );
    await waitFor(() =>
      expect(first.result.current.data).toEqual(makeForecast(18)),
    );
    first.unmount();

    const second = renderHook(
      () => useWeatherForecast({ getWeatherForecast }, budapest),
      { wrapper: makeWrapper(secondClient) },
    );
    await waitFor(() => expect(getWeatherForecast).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(second.result.current.data).toEqual(makeForecast(18)),
    );

    firstClient.clear();
    secondClient.clear();
  });

  it('garbage collects an inactive forecast after the configured cache lifetime', async () => {
    vi.useFakeTimers();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false, gcTime: weatherQueryPolicy.gcTimeMs },
      },
    });
    const forecastKey = weatherQueryKeys.forecast(
      budapest.latitude,
      budapest.longitude,
    );
    queryClient.setQueryData(forecastKey, makeForecast(18));
    const { unmount } = renderHook(
      () => useWeatherForecast({ getWeatherForecast: vi.fn() }, budapest),
      { wrapper: makeWrapper(queryClient) },
    );

    try {
      expect(queryClient.getQueryData(forecastKey)).toEqual(makeForecast(18));
      unmount();
      await vi.advanceTimersByTimeAsync(weatherQueryPolicy.gcTimeMs);
      expect(queryClient.getQueryData(forecastKey)).toBeUndefined();
    } finally {
      queryClient.clear();
      vi.useRealTimers();
    }
  });
});
