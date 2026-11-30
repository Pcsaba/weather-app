export type WeatherCondition =
  | 'clear'
  | 'mainly-clear'
  | 'partly-cloudy'
  | 'overcast'
  | 'fog'
  | 'drizzle'
  | 'freezing-drizzle'
  | 'rain'
  | 'freezing-rain'
  | 'snow'
  | 'showers'
  | 'thunderstorm'
  | 'unknown';

export type CalendarDate = string;

export type City = {
  id: number;
  name: string;
  country: string | null;
  admin1: string | null;
  latitude: number;
  longitude: number;
  timezone?: string;
};

export type CurrentWeather = {
  temperatureC: number | null;
  condition: WeatherCondition;
  isDay: boolean | null;
  localTime: string;
};

export type DailyForecast = {
  date: CalendarDate;
  condition: WeatherCondition;
  minimumTemperatureC: number | null;
  maximumTemperatureC: number | null;
  precipitationProbabilityPercent: number | null;
};

export type WeatherForecast = {
  timezone: string;
  current: CurrentWeather;
  days: DailyForecast[];
};
