import { useState } from 'react';
import type { WeatherApplicationPorts } from '../application/ports/weatherApplicationPorts';
import { useCitySearch } from './useCitySearch';
import { useWeatherForecast } from './useWeatherForecast';
import { useWeatherSelection } from './useWeatherSelection';

export function useWeatherApplication(ports: WeatherApplicationPorts) {
  const [searchTerm, setSearchTerm] = useState('');
  const selection = useWeatherSelection(ports.selectedCityStore);
  const search = useCitySearch(ports.citySearch, searchTerm);
  const forecast = useWeatherForecast(ports.forecast, selection.selectedCity);

  return {
    ...selection,
    searchTerm,
    setSearchTerm,
    search,
    forecast,
  };
}
