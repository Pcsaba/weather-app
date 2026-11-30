import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { City } from '../domain/weather';
import type { SelectedCityStore } from '../application/ports/selectedCityStore';
import { useWeatherSelection } from './useWeatherSelection';

const city: City = {
  id: 1,
  name: 'Budapest',
  country: 'Magyarország',
  admin1: null,
  latitude: 47.5,
  longitude: 19.04,
};

describe('useWeatherSelection', () => {
  it('opens search when storage is unavailable and keeps an explicit choice in session state', () => {
    const saveSelectedCity = vi.fn(() => {
      throw new Error('Storage is unavailable');
    });
    const store: SelectedCityStore = {
      readSelectedCity: () => {
        throw new Error('Storage is unavailable');
      },
      saveSelectedCity,
    };

    const { result } = renderHook(() => useWeatherSelection(store));

    expect(result.current.selectedCity).toBeNull();
    expect(result.current.isCityDialogOpen).toBe(true);
    act(() => result.current.selectCity(city));
    expect(result.current.selectedCity).toEqual(city);
    expect(result.current.isCityDialogOpen).toBe(false);
    expect(saveSelectedCity).toHaveBeenCalledWith(city);
  });
});
