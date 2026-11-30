import type { CitySearchProvider } from './citySearchProvider';
import type { ForecastProvider } from './forecastProvider';
import type { SelectedCityStore } from './selectedCityStore';

export type WeatherApplicationPorts = {
  citySearch: CitySearchProvider;
  forecast: ForecastProvider;
  selectedCityStore: SelectedCityStore;
};
