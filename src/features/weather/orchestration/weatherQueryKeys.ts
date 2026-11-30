const forecastRequest = {
  days: 7,
  timezone: 'auto',
  temperatureUnit: 'celsius',
} as const;

export const weatherQueryKeys = {
  all: ['weather'] as const,
  citySearch: (query: string, language = 'hu') =>
    [...weatherQueryKeys.all, 'city-search', language, query] as const,
  forecast: (latitude: number | null, longitude: number | null) =>
    [
      ...weatherQueryKeys.all,
      'forecast',
      latitude,
      longitude,
      forecastRequest.days,
      forecastRequest.timezone,
      forecastRequest.temperatureUnit,
    ] as const,
};

export const weatherQueryPolicy = {
  searchDebounceMs: 300,
  minimumSearchLength: 2,
  searchStaleTimeMs: 10 * 60 * 1000,
  forecastStaleTimeMs: 5 * 60 * 1000,
  gcTimeMs: 30 * 60 * 1000,
} as const;
