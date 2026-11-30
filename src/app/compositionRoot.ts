import type { CitySearchProvider } from '../features/weather/application/ports/citySearchProvider';
import type { ForecastProvider } from '../features/weather/application/ports/forecastProvider';
import type { SelectedCityStore } from '../features/weather/application/ports/selectedCityStore';
import { openMeteoProvider } from '../features/weather/infrastructure/openMeteo/openMeteoProvider';
import { localStorageSelectedCityStore } from '../features/weather/infrastructure/storage/localStorageSelectedCityStore';

export type WeatherApplicationPorts = {
  citySearch: CitySearchProvider;
  forecast: ForecastProvider;
  selectedCityStore: SelectedCityStore;
};

export const weatherApplicationPorts = {
  citySearch: openMeteoProvider,
  forecast: openMeteoProvider,
  selectedCityStore: localStorageSelectedCityStore,
} satisfies WeatherApplicationPorts;
