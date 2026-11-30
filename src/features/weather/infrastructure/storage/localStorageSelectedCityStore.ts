import { z } from 'zod';
import { isValidTimeZone } from '../../domain/calendarDate';
import type { City } from '../../domain/weather';
import type { SelectedCityStore } from '../../application/ports/selectedCityStore';

export const SELECTED_CITY_STORAGE_KEY = 'weather-app:selected-city:v1';

const citySchema = z.object({
  id: z.number().int().positive(),
  name: z.string().trim().min(1),
  country: z.string().nullable(),
  admin1: z.string().nullable(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().refine(isValidTimeZone).optional(),
});

function getStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readSelectedCity(): City | null {
  const storage = getStorage();
  if (storage === null) return null;

  try {
    const stored = storage.getItem(SELECTED_CITY_STORAGE_KEY);
    if (stored === null) return null;

    const storedValue: unknown = JSON.parse(stored);
    const parsed = citySchema.safeParse(storedValue);
    if (parsed.success) {
      const { timezone, ...city } = parsed.data;
      return timezone === undefined ? city : { ...city, timezone };
    }

    storage.removeItem(SELECTED_CITY_STORAGE_KEY);
    return null;
  } catch {
    try {
      storage.removeItem(SELECTED_CITY_STORAGE_KEY);
    } catch {
      return null;
    }
    return null;
  }
}

export function saveSelectedCity(city: City): boolean {
  const parsed = citySchema.safeParse(city);
  if (!parsed.success) return false;

  const storage = getStorage();
  if (storage === null) return false;

  try {
    storage.setItem(SELECTED_CITY_STORAGE_KEY, JSON.stringify(parsed.data));
    return true;
  } catch {
    return false;
  }
}

export const localStorageSelectedCityStore = {
  readSelectedCity,
  saveSelectedCity,
} satisfies SelectedCityStore;
