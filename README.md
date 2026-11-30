# Weather App

A React and TypeScript weather dashboard. The application-owned weather domain
and Open-Meteo data boundary are implemented; dashboard and city-search
presentation are delivered in later, owner-approved phases.

## Requirements

- Node.js `24.22.3`
- npm `11.19.1` (bundled with the pinned Node.js release)

Use a Node version manager that reads `.nvmrc`, or install the exact version
listed above.

## Setup

```sh
npm ci
npm run dev
```

Vite prints the local development URL in the terminal.

## Quality checks

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
```

`npm run test:coverage` produces an informational coverage report. Browser tests
are run with `npm run test:e2e` once the Playwright flow is added.

## Architecture

- `src/app/` contains the application entry point and the minimal MUI and
  TanStack Query providers. `compositionRoot.ts` is the single place that
  binds application ports to concrete adapters.
- `src/test/` contains the shared Vitest and MSW setup.
- `src/features/weather/domain/` contains provider-independent city and weather
  models, WMO condition normalization, domain errors, and calendar-date helpers.
- `src/features/weather/application/` defines provider and selected-city storage
  ports using application-owned domain types.
- `src/features/weather/infrastructure/openMeteo/` contains the Axios API
  client, Open-Meteo adapter, Zod response schemas, and DTO mapping.
- `src/features/weather/infrastructure/storage/` implements selected-city
  persistence with versioned local storage.

Application and infrastructure depend on domain types. Infrastructure
implements the provider contracts defined by application, while the app
composition root wires the concrete adapters. Query hooks and cache
orchestration are added in a later phase.

The Open-Meteo adapters call the Geocoding API and Forecast API directly from
the browser. The free API is limited to non-commercial use and request quotas;
weather data requires CC BY 4.0 attribution. Geocoding locations are based on
GeoNames and require corresponding attribution. Review the current
[Open-Meteo Terms](https://open-meteo.com/en/terms),
[data licence and attribution](https://open-meteo.com/en/license), and
[Geocoding API documentation](https://open-meteo.com/en/docs/geocoding-api)
before public or commercial use. The assessment's public hosting eligibility
has not been established. The UI and its visible attribution are not part of
the current data-integration phase.

The HTTP boundary and mapping tests use MSW fixtures; the automated suite does
not call the live weather service. This project is not an official Medicare
product.
