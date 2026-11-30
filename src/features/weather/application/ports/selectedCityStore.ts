import type { City } from '../../domain/weather';

export interface SelectedCityStore {
  readSelectedCity(): City | null;
  saveSelectedCity(city: City): boolean;
}
