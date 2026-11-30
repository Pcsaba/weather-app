# Weather App

A Hungarian-language weather dashboard built as a frontend assessment. Search
for a city to view current conditions, a seven-day forecast, and daily high
temperatures. This is not an official Medicare product.

[Live Demo](https://pcsaba.github.io/weather-app/)

## Features

- Search for a city and save the selected location in browser storage.
- View current conditions and a seven-day forecast with weather icons,
  precipitation probability, and daily minimum and maximum temperatures.
- Explore daily high temperatures in a chart, with the forecast list available
  as an equivalent text view.
- Use the city search with a keyboard; see explicit loading, empty, retry, and
  unavailable-data states. Missing measurements remain unavailable rather than
  appearing as zero.
- Responsive layout, including support for narrow mobile screens.

## Technology

React 19, TypeScript 6, Vite 8, MUI 9, TanStack Query 5, Axios, Zod 4,
Recharts 3, Vitest 5, React Testing Library, MSW 3, Playwright 1, ESLint 10,
Prettier 3, and GitHub Actions.

## Requirements and setup

- Node.js `24.22.3` and npm `11.19.1` (pinned in `.nvmrc` and `package.json`).
- Chromium for browser tests: `npx playwright install chromium`.

```sh
npm ci
npm run dev
```

The app calls the Open-Meteo Geocoding and Forecast APIs from the browser. It
requires no API key or backend.

## Available scripts

| Command                 | Purpose                                                     |
| ----------------------- | ----------------------------------------------------------- |
| `npm run dev`           | Start the Vite development server.                          |
| `npm run build`         | Production build using Vite.                                |
| `npm run preview`       | Serve the production build locally.                         |
| `npm run typecheck`     | Typecheck application, tooling, and browser tests.          |
| `npm run lint`          | Run ESLint with warnings treated as errors.                 |
| `npm run format:check`  | Check formatting with Prettier.                             |
| `npm test`              | Run unit and integration tests once.                        |
| `npm run test:coverage` | Produce an informational coverage report.                   |
| `npm run test:e2e`      | Run Playwright against the production preview; build first. |

## Architecture and testing

- `src/features/weather/domain/` contains application-owned city, weather, and
  calendar-date models. Open-Meteo response validation and mapping stay in
  `src/features/weather/infrastructure/openMeteo/`.
- Application ports define city search, forecast, and selected-city storage
  contracts. `src/app/compositionRoot.ts` connects those ports to the
  Open-Meteo and local-storage adapters.
- TanStack Query owns remote search and forecast state. React owns dialog and
  selection state; browser storage persists only the selected city. Forecasts
  are cached by coordinates, without reusing one city's data for another.
- Unit and integration tests use Vitest, React Testing Library, and MSW to cover
  provider requests, mapping, persistence, query behavior, and UI states without
  live API calls.
- Playwright tests the production preview under `/weather-app/`. It intercepts
  both Open-Meteo APIs with deterministic fixtures and covers first visit,
  city search and selection, forecast and chart rendering, reload persistence,
  city switching, errors, and a 320-pixel viewport.

Run the quality checks with:

```sh
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:coverage
```

## Data sources and attribution

Weather data is provided by [Open-Meteo](https://open-meteo.com/) under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); the app identifies
its data transformations. Geocoding locations are based on
[GeoNames](https://www.geonames.org/). Attribution links appear in the app.
Open-Meteo's free API is for non-commercial use, and this demo's eligibility
for its assessment use has been confirmed. See the [Terms](https://open-meteo.com/en/terms)
and [pricing](https://open-meteo.com/en/pricing).

## Deployment

The app is published on GitHub Pages at the live demo link above. A manually
dispatched workflow on `main` deploys the artifact only after the quality checks
succeed. Pushes and pull requests run checks but do not deploy. Vite uses the
`/weather-app/` project path.

## Known limitations

- The free weather API is rate-limited and has no uptime guarantee; data may be
  unavailable or delayed.
- There is no backend or persisted weather cache; only the selected city is saved.
- The forecast panel now uses a translucent dark background behind white text
  to improve readability while retaining the original blue gradient. The
  current-weather panel and footer still show white text over the lighter
  gradient. No full-interface contrast audit was run after this change; no
  WCAG AA conformance is claimed.
