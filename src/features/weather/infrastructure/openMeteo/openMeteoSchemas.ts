import { z } from 'zod';

const nullableNumber = z.number().finite().nullable();

export const geocodingResponseSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().int().positive(),
        name: z.string().min(1),
        latitude: z.number().finite().min(-90).max(90),
        longitude: z.number().finite().min(-180).max(180),
        country: z.string().nullable().optional(),
        admin1: z.string().nullable().optional(),
        timezone: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

export const forecastResponseSchema = z.object({
  timezone: z.string().min(1),
  current_units: z.object({ temperature_2m: z.string() }),
  daily_units: z.object({
    temperature_2m_min: z.string(),
    temperature_2m_max: z.string(),
    precipitation_probability_max: z.string(),
  }),
  current: z.object({
    time: z.string().min(1),
    temperature_2m: nullableNumber.optional(),
    weather_code: z.number().int().nullable().optional(),
    is_day: z.number().int().min(0).max(1).nullable().optional(),
  }),
  daily: z.object({
    time: z.array(z.string()),
    weather_code: z.array(z.number().int().nullable()),
    temperature_2m_min: z.array(nullableNumber),
    temperature_2m_max: z.array(nullableNumber),
    precipitation_probability_max: z.array(nullableNumber),
  }),
});

export type GeocodingResponseDto = z.infer<typeof geocodingResponseSchema>;
export type ForecastResponseDto = z.infer<typeof forecastResponseSchema>;
