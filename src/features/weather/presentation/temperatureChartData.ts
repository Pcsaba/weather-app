import { parseCalendarDate } from '../domain/calendarDate';
import type { DailyForecast, WeatherCondition } from '../domain/weather';

export type TemperatureChartDatum = {
  date: DailyForecast['date'];
  weekday: string;
  weekdayShort: string;
  maximumTemperatureC: number | null;
  minimumTemperatureC: number | null;
  precipitationProbabilityPercent: number | null;
  condition: WeatherCondition;
};

const shortWeekdayLabels: Record<string, string> = {
  hétfő: 'Hét',
  kedd: 'Ked',
  szerda: 'Sze',
  csütörtök: 'Csü',
  péntek: 'Pén',
  szombat: 'Szo',
  vasárnap: 'Vas',
};

export function createTemperatureChartData(
  days: readonly DailyForecast[],
): TemperatureChartDatum[] {
  const weekdayFormatter = new Intl.DateTimeFormat('hu-HU', {
    weekday: 'long',
    timeZone: 'UTC',
  });

  return days.map((day) => {
    const [year, month, date] = parseCalendarDate(day.date)
      .split('-')
      .map(Number);
    const dateValue = new Date(
      Date.UTC(year ?? 0, (month ?? 1) - 1, date ?? 1),
    );
    const weekday = weekdayFormatter.format(dateValue);

    return {
      date: day.date,
      weekday,
      weekdayShort: shortWeekdayLabels[weekday] ?? weekday,
      maximumTemperatureC: day.maximumTemperatureC,
      minimumTemperatureC: day.minimumTemperatureC,
      precipitationProbabilityPercent: day.precipitationProbabilityPercent,
      condition: day.condition,
    };
  });
}
