import type { City } from '../../domain/weather';

export interface CitySearchProvider {
  searchCities(query: string, signal?: AbortSignal): Promise<City[]>;
}
