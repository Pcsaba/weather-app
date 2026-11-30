import {
  getNextCalendarDate,
  isValidTimeZone,
  parseCalendarDate,
} from '../../domain/calendarDate';
import { WeatherProviderError } from '../../application/weatherProviderError';
import { InvalidCalendarDateError } from '../../domain/domainErrors';
import { normalizeWeatherCode } from '../../domain/weatherCondition';
import type {
  City,
  DailyForecast,
  WeatherForecast,
} from '../../domain/weather';
import type {
  ForecastResponseDto,
  GeocodingResponseDto,
} from './openMeteoSchemas';

function parseProviderDate(value: string) {
  try {
    return parseCalendarDate(value);
  } catch (error) {
    if (error instanceof InvalidCalendarDateError) {
      throw new WeatherProviderError(
        'invalid-response',
        'Forecast contains an invalid calendar date.',
        { cause: error },
      );
    }

    throw error;
  }
}

function optionalText(value: string | null | undefined): string | null {
  return value?.trim() ? value.trim() : null;
}

export function mapGeocodingResponse(dto: GeocodingResponseDto): City[] {
  return (dto.results ?? []).map((result) => {
    const timezone = optionalText(result.timezone);
    if (timezone !== null && !isValidTimeZone(timezone)) {
      throw new WeatherProviderError(
        'invalid-response',
        'Geocoding returned an invalid time zone.',
      );
    }

    const city: City = {
      id: result.id,
      name: result.name.trim(),
      country: optionalText(result.country),
      admin1: optionalText(result.admin1),
      latitude: result.latitude,
      longitude: result.longitude,
    };

    return timezone === null ? city : { ...city, timezone };
  });
}

function assertSevenDays(dto: ForecastResponseDto): void {
  const lengths = [
    dto.daily.time.length,
    dto.daily.weather_code.length,
    dto.daily.temperature_2m_min.length,
    dto.daily.temperature_2m_max.length,
    dto.daily.precipitation_probability_max.length,
  ];

  if (lengths.some((length) => length !== 7)) {
    throw new WeatherProviderError(
      'invalid-response',
      'Forecast must contain seven aligned calendar days.',
    );
  }

  const parsedDates = dto.daily.time.map(parseProviderDate);
  for (let index = 1; index < parsedDates.length; index += 1) {
    const previousDate = parsedDates[index - 1];
    const currentDate = parsedDates[index];
    if (
      previousDate === undefined ||
      currentDate === undefined ||
      currentDate !== getNextCalendarDate(previousDate)
    ) {
      throw new WeatherProviderError(
        'invalid-response',
        'Forecast dates must be consecutive calendar days.',
      );
    }
  }

  if (dto.current_units.temperature_2m !== '°C') {
    throw new WeatherProviderError(
      'invalid-response',
      'Current temperature unit is not Celsius.',
    );
  }

  if (
    dto.daily_units.temperature_2m_min !== '°C' ||
    dto.daily_units.temperature_2m_max !== '°C' ||
    dto.daily_units.precipitation_probability_max !== '%'
  ) {
    throw new WeatherProviderError(
      'invalid-response',
      'Forecast units do not match the requested units.',
    );
  }

  if (!isValidTimeZone(dto.timezone)) {
    throw new WeatherProviderError(
      'invalid-response',
      'Forecast contains an invalid time zone.',
    );
  }
}

export function mapForecastResponse(dto: ForecastResponseDto): WeatherForecast {
  assertSevenDays(dto);

  const days: DailyForecast[] = dto.daily.time.map((rawDate, index) => {
    const date = parseProviderDate(rawDate);
    const code = dto.daily.weather_code[index];
    const minimumTemperatureC = dto.daily.temperature_2m_min[index];
    const maximumTemperatureC = dto.daily.temperature_2m_max[index];
    const precipitationProbabilityPercent =
      dto.daily.precipitation_probability_max[index];

    if (
      code === undefined ||
      minimumTemperatureC === undefined ||
      maximumTemperatureC === undefined ||
      precipitationProbabilityPercent === undefined
    ) {
      throw new WeatherProviderError(
        'invalid-response',
        'Forecast arrays are not aligned.',
      );
    }

    if (
      minimumTemperatureC !== null &&
      maximumTemperatureC !== null &&
      minimumTemperatureC > maximumTemperatureC
    ) {
      throw new WeatherProviderError(
        'invalid-response',
        'Forecast minimum exceeds its maximum.',
      );
    }

    if (
      precipitationProbabilityPercent !== null &&
      (precipitationProbabilityPercent < 0 ||
        precipitationProbabilityPercent > 100)
    ) {
      throw new WeatherProviderError(
        'invalid-response',
        'Precipitation probability is outside 0–100%.',
      );
    }

    return {
      date,
      condition: normalizeWeatherCode(code),
      minimumTemperatureC,
      maximumTemperatureC,
      precipitationProbabilityPercent,
    };
  });

  const currentCode = dto.current.weather_code ?? null;
  const dayValue = dto.current.is_day;

  return {
    timezone: dto.timezone,
    current: {
      temperatureC: dto.current.temperature_2m ?? null,
      condition: normalizeWeatherCode(currentCode),
      isDay:
        dayValue === undefined || dayValue === null ? null : dayValue === 1,
      localTime: dto.current.time,
    },
    days,
  };
}
