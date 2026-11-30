import { getWeekdayLabel, parseCalendarDate } from '../domain/calendarDate';
import type { CalendarDate, WeatherCondition } from '../domain/weather';

const conditionLabels: Record<WeatherCondition, string> = {
  clear: 'Tiszta idő',
  'mainly-clear': 'Túlnyomóan derült',
  'partly-cloudy': 'Részben felhős',
  overcast: 'Borult',
  fog: 'Köd',
  drizzle: 'Szitálás',
  'freezing-drizzle': 'Ónos szitálás',
  rain: 'Eső',
  'freezing-rain': 'Ónos eső',
  snow: 'Havazás',
  showers: 'Zápor',
  thunderstorm: 'Zivatar',
  unknown: 'Ismeretlen időjárás',
};

const conditionSymbols: Record<WeatherCondition, string> = {
  clear: '☀',
  'mainly-clear': '🌤',
  'partly-cloudy': '⛅',
  overcast: '☁',
  fog: '≋',
  drizzle: '🌦',
  'freezing-drizzle': '🌧',
  rain: '🌧',
  'freezing-rain': '🌧',
  snow: '❄',
  showers: '🌦',
  thunderstorm: '⛈',
  unknown: '·',
};

export function getConditionLabel(condition: WeatherCondition): string {
  return conditionLabels[condition];
}

export function getConditionSymbol(condition: WeatherCondition): string {
  return conditionSymbols[condition];
}

export function formatTemperature(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)} °C`;
}

export function formatProbability(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}%`;
}

export function formatCalendarDate(value: CalendarDate): string {
  const [year, month, day] = parseCalendarDate(value).split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));

  return new Intl.DateTimeFormat('hu-HU', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatForecastDay(value: CalendarDate): string {
  const weekday = getWeekdayLabel(value);
  return `${weekday[0]?.toLocaleUpperCase('hu-HU') ?? ''}${weekday.slice(1)}`;
}

export function getCityLocationLabel(city: {
  country: string | null;
  admin1: string | null;
}): string {
  return [city.admin1, city.country].filter(Boolean).join(', ');
}
