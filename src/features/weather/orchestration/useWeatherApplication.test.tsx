import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { City, WeatherForecast } from '../domain/weather';
import type { WeatherApplicationPorts } from '../application/ports/weatherApplicationPorts';
import { useWeatherApplication } from './useWeatherApplication';

const budapest: City = {
  id: 3054643,
  name: 'Budapest',
  country: 'Magyarország',
  admin1: 'Budapest',
  latitude: 47.498,
  longitude: 19.04,
};

const forecast: WeatherForecast = {
  timezone: 'Europe/Budapest',
  current: {
    temperatureC: 20,
    condition: 'clear',
    isDay: true,
    localTime: '2026-11-30T12:00',
  },
  days: [],
};

function createHarness(ports: WeatherApplicationPorts) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });

  function wrapper({ children }: PropsWithChildren) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }

  return {
    queryClient,
    wrapper,
    ports,
  };
}

describe('useWeatherApplication', () => {
  it('debounces search and only persists and forecasts after explicit selection', async () => {
    const searchCities = vi.fn(() => Promise.resolve([budapest]));
    const getWeatherForecast = vi.fn(() => Promise.resolve(forecast));
    const saveSelectedCity = vi.fn(() => true);
    const harness = createHarness({
      citySearch: { searchCities },
      forecast: { getWeatherForecast },
      selectedCityStore: {
        readSelectedCity: () => null,
        saveSelectedCity,
      },
    });

    try {
      const { result } = renderHook(
        () => useWeatherApplication(harness.ports),
        {
          wrapper: harness.wrapper,
        },
      );

      expect(result.current.isCityDialogOpen).toBe(true);
      expect(getWeatherForecast).not.toHaveBeenCalled();
      expect(saveSelectedCity).not.toHaveBeenCalled();

      act(() => result.current.closeCityDialog());
      expect(result.current.isCityDialogOpen).toBe(false);
      act(() => result.current.openCityDialog());
      expect(result.current.isCityDialogOpen).toBe(true);

      act(() => result.current.setSearchTerm('  bu  '));
      expect(result.current.search.cities).toEqual([]);
      expect(searchCities).not.toHaveBeenCalled();

      await new Promise((resolve) => window.setTimeout(resolve, 250));
      expect(searchCities).not.toHaveBeenCalled();

      await new Promise((resolve) => window.setTimeout(resolve, 100));
      expect(searchCities).toHaveBeenCalledTimes(1);
      await waitFor(() =>
        expect(result.current.search.cities).toEqual([budapest]),
      );
      expect(searchCities).toHaveBeenCalledWith('bu', expect.any(AbortSignal));
      expect(getWeatherForecast).not.toHaveBeenCalled();

      act(() => result.current.selectCity(budapest));
      expect(result.current.selectedCity).toEqual(budapest);
      expect(result.current.isCityDialogOpen).toBe(false);
      expect(saveSelectedCity).toHaveBeenCalledWith(budapest);
      await waitFor(() =>
        expect(result.current.forecast.data).toEqual(forecast),
      );
      expect(getWeatherForecast).toHaveBeenCalledWith(
        { latitude: budapest.latitude, longitude: budapest.longitude },
        expect.any(AbortSignal),
      );
    } finally {
      harness.queryClient.clear();
    }
  });

  it('restores a saved city and keeps its forecast scoped to that city', async () => {
    const getWeatherForecast = vi.fn(() => Promise.resolve(forecast));
    const harness = createHarness({
      citySearch: { searchCities: vi.fn(() => Promise.resolve([])) },
      forecast: { getWeatherForecast },
      selectedCityStore: {
        readSelectedCity: () => budapest,
        saveSelectedCity: () => true,
      },
    });

    const { result } = renderHook(() => useWeatherApplication(harness.ports), {
      wrapper: harness.wrapper,
    });

    await waitFor(() => expect(result.current.forecast.data).toEqual(forecast));
    expect(result.current.selectedCity).toEqual(budapest);
    expect(result.current.isCityDialogOpen).toBe(false);
    expect(getWeatherForecast).toHaveBeenCalledWith(
      { latitude: budapest.latitude, longitude: budapest.longitude },
      expect.any(AbortSignal),
    );
    harness.queryClient.clear();
  });
});
