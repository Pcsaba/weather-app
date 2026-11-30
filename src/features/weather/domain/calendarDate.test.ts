import { describe, expect, it } from 'vitest';
import {
  getNextCalendarDate,
  getWeekdayLabel,
  isValidTimeZone,
  parseCalendarDate,
} from './calendarDate';
import { InvalidCalendarDateError } from './domainErrors';

describe('calendar dates', () => {
  it('accepts leap days and formats weekdays as calendar dates in UTC', () => {
    expect(parseCalendarDate('2024-02-29')).toBe('2024-02-29');
    expect(getWeekdayLabel('2024-02-29')).toBe('csütörtök');
  });

  it.each(['2023-02-29', '2024-13-01', '2024-2-01', '2024-01-01T00:00'])(
    'rejects malformed calendar date %s',
    (value) => {
      expect(() => parseCalendarDate(value)).toThrow(InvalidCalendarDateError);
    },
  );

  it('recognizes valid IANA zones and rejects unknown names', () => {
    expect(isValidTimeZone('Europe/Budapest')).toBe(true);
    expect(isValidTimeZone('Not/A_Time_Zone')).toBe(false);
  });

  it('advances calendar dates across month and year boundaries', () => {
    expect(getNextCalendarDate('2024-02-29')).toBe('2024-03-01');
    expect(getNextCalendarDate('2024-12-31')).toBe('2025-01-01');
  });
});
