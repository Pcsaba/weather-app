import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  SELECTED_CITY_STORAGE_KEY,
  localStorageSelectedCityStore,
} from './localStorageSelectedCityStore';
import type { City } from '../../domain/weather';

const budapest: City = {
  id: 1,
  name: 'Budapest',
  country: 'Magyarország',
  admin1: 'Budapest',
  latitude: 47.4979,
  longitude: 19.0402,
  timezone: 'Europe/Budapest',
};

describe('selected city storage', () => {
  beforeEach(() => localStorage.clear());

  it('persists and restores only a validated selected city', () => {
    expect(localStorageSelectedCityStore.saveSelectedCity(budapest)).toBe(true);
    expect(localStorage.getItem(SELECTED_CITY_STORAGE_KEY)).toContain(
      'Budapest',
    );
    expect(localStorageSelectedCityStore.readSelectedCity()).toEqual(budapest);
  });

  it('recovers from corrupt JSON and invalid stored city data', () => {
    localStorage.setItem(SELECTED_CITY_STORAGE_KEY, '{');
    expect(localStorageSelectedCityStore.readSelectedCity()).toBeNull();
    expect(localStorage.getItem(SELECTED_CITY_STORAGE_KEY)).toBeNull();

    localStorage.setItem(
      SELECTED_CITY_STORAGE_KEY,
      JSON.stringify({ ...budapest, latitude: 100 }),
    );
    expect(localStorageSelectedCityStore.readSelectedCity()).toBeNull();
    expect(localStorage.getItem(SELECTED_CITY_STORAGE_KEY)).toBeNull();

    localStorage.setItem(
      SELECTED_CITY_STORAGE_KEY,
      JSON.stringify({ ...budapest, timezone: 'Not/A_Time_Zone' }),
    );
    expect(localStorageSelectedCityStore.readSelectedCity()).toBeNull();
    expect(localStorage.getItem(SELECTED_CITY_STORAGE_KEY)).toBeNull();
  });

  it('keeps the session usable when storage reads or writes are unavailable', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage is blocked.');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage is full.');
    });

    expect(localStorageSelectedCityStore.readSelectedCity()).toBeNull();
    expect(localStorageSelectedCityStore.saveSelectedCity(budapest)).toBe(
      false,
    );
  });

  it('does not store invalid cities', () => {
    expect(
      localStorageSelectedCityStore.saveSelectedCity({
        ...budapest,
        latitude: Number.NaN,
      }),
    ).toBe(false);
    expect(localStorage.getItem(SELECTED_CITY_STORAGE_KEY)).toBeNull();
  });
});
