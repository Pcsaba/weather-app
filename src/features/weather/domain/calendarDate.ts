import { WeatherDataError } from './weatherError';
import type { CalendarDate } from './weather';

const CALENDAR_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseCalendarDate(value: string): CalendarDate {
  const match = CALENDAR_DATE_PATTERN.exec(value);
  if (!match) {
    throw new WeatherDataError(
      'invalid-response',
      'Forecast contains an invalid calendar date.',
    );
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(0);
  parsed.setUTCHours(0, 0, 0, 0);
  parsed.setUTCFullYear(year, month - 1, day);

  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    throw new WeatherDataError(
      'invalid-response',
      'Forecast contains an invalid calendar date.',
    );
  }

  return value;
}

export function getWeekdayLabel(value: CalendarDate, locale = 'hu-HU'): string {
  const date = parseCalendarDate(value);
  const [year, month, day] = date.split('-').map(Number);
  const utcDate = new Date(0);
  utcDate.setUTCHours(0, 0, 0, 0);
  utcDate.setUTCFullYear(year ?? 0, (month ?? 1) - 1, day ?? 1);

  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(utcDate);
}

export function getNextCalendarDate(value: CalendarDate): CalendarDate {
  const date = parseCalendarDate(value);
  const [year, month, day] = date.split('-').map(Number);
  const next = new Date(0);
  next.setUTCHours(0, 0, 0, 0);
  next.setUTCFullYear(year ?? 0, (month ?? 1) - 1, (day ?? 1) + 1);

  return [
    String(next.getUTCFullYear()).padStart(4, '0'),
    String(next.getUTCMonth() + 1).padStart(2, '0'),
    String(next.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
