import type { WeatherApplicationPorts } from '../features/weather/application/ports/weatherApplicationPorts';
import { openMeteoProvider } from '../features/weather/infrastructure/openMeteo/openMeteoProvider';
import { localStorageSelectedCityStore } from '../features/weather/infrastructure/storage/localStorageSelectedCityStore';

export const weatherApplicationPorts = {
  citySearch: openMeteoProvider,
  forecast: openMeteoProvider,
  selectedCityStore: localStorageSelectedCityStore,
} satisfies WeatherApplicationPorts;
