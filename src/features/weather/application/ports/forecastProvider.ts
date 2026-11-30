import type { City, WeatherForecast } from '../../domain/weather';

export interface ForecastProvider {
  getWeatherForecast(
    city: Pick<City, 'latitude' | 'longitude'>,
    signal?: AbortSignal,
  ): Promise<WeatherForecast>;
}
