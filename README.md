# Weather App

A Hungarian-language weather dashboard built as a frontend assessment. Select a
city to view current conditions, a seven-day forecast, and a daily maximum
temperature chart. This project is not an official Medicare product.

## Features

- Search and select a city, with the selection saved in browser storage.
- Current temperature and condition, followed by seven local-calendar-day
  forecasts and a maximum-temperature chart.
- Loading, empty, retry, and unavailable-data states; missing measurements stay
  unavailable instead of being shown as zero.
- Responsive layout and keyboard-operable city search and chart.

## Technology

React 19, TypeScript 6, Vite 8, MUI 9, TanStack Query 5, Axios, Zod 4,
Recharts 3, Vitest 5, React Testing Library, MSW 3, Playwright 1, ESLint 10,
Prettier 3, and GitHub Actions.

## Requirements and setup

- Node.js `24.22.3` and npm `11.19.1` (pinned by `.nvmrc` and `package.json`).
- Chromium for browser tests; install it with `npx playwright install chromium`.

```sh
npm ci
npm run dev
```

Vite prints the local development URL. The app calls the Open-Meteo Geocoding
and Forecast APIs directly from the browser; no API key or server is used.

## Available scripts

| Command                 | Purpose                                                     |
| ----------------------- | ----------------------------------------------------------- |
| `npm run dev`           | Start the local Vite development server.                    |
| `npm run build`         | TypeScript-independent Vite production build.               |
| `npm run preview`       | Serve the production build locally.                         |
| `npm run typecheck`     | Typecheck application, tooling, and browser tests.          |
| `npm run lint`          | Run ESLint with warnings treated as errors.                 |
| `npm run format:check`  | Check formatting with Prettier.                             |
| `npm test`              | Run unit and integration tests once.                        |
| `npm run test:coverage` | Produce an informational Vitest coverage report.            |
| `npm run test:e2e`      | Run Playwright against the production preview. Build first. |

## Testing and build

The unit and integration suite uses Vitest, React Testing Library, and MSW to
exercise provider HTTP boundaries, mapping, persistence, query behavior, and UI
flows without live API calls. Playwright intercepts both Open-Meteo endpoints
with deterministic fixtures and checks first visit, search, selection,
forecast/chart rendering, reload persistence, city switching, errors, and a
320-pixel mobile viewport.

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

The browser test server serves the production output under `/weather-app/`, the
same project path used on GitHub Pages.

## Architecture and technical decisions

- `src/features/weather/domain/` defines application-owned city, weather, and
  calendar-date models. Open-Meteo DTO validation and mapping stay in
  `infrastructure/openMeteo/`.
- Application ports separate city search, forecasts, and selected-city storage
  from the concrete adapters wired in `src/app/compositionRoot.ts`.
- TanStack Query owns remote search and forecast state. React state owns the
  dialog and selected city; local storage persists only the selected city.
- Search is debounced and requires an explicit result selection. Forecasts are
  cached by coordinates, and switching cities never reuses another city's
  forecast as placeholder data.
- Date-only forecasts use the selected location's calendar dates. Missing
  values remain empty; there is no default city or geolocation.

## Data source, attribution, and usage terms

Weather data and forecasts are from
[Open-Meteo](https://open-meteo.com/), under
[Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
The app maps the API values into Celsius and Hungarian labels. Geocoding
locations are based on [GeoNames](https://www.geonames.org/) data. Attribution
links are shown in the app footer beside the dashboard data.

Open-Meteo's free API terms limit use to non-commercial purposes and publish
request quotas. The terms describe promotional activities as commercial use.
Although this is an unpaid, public job-application demo, the published terms do
not clearly resolve whether that use qualifies for the free tier. Confirm this
with Open-Meteo before enabling the public GitHub Pages deployment. This
repository makes no claim that the demo's public hosting has been approved.
See the current [Terms](https://open-meteo.com/en/terms),
[pricing](https://open-meteo.com/en/pricing),
[data licence](https://open-meteo.com/en/license), and
[Geocoding API documentation](https://open-meteo.com/en/docs/geocoding-api).

## GitHub Pages preparation

The Vite build uses `/weather-app/`, matching the repository name. The CI
workflow tests the production preview, then on a manually dispatched run from
`main` uploads that same verified `dist` artifact and deploys it only after the
quality job succeeds. Pushes and pull requests never deploy.

Before deployment:

1. Resolve the Open-Meteo free-tier eligibility question for this public demo.
2. In the repository, open **Settings → Pages** and set **Build and deployment
   → Source** to **GitHub Actions**.
3. Keep the default branch as `main`; optionally add a deployment protection
   rule to the `github-pages` environment for the default branch.
4. After the change is pushed and its CI run succeeds, select **Actions → CI →
   Run workflow**, choose `main`, and start the workflow. The deploy job is
   guarded to `main` and uses the artifact built and tested in that run.

Deployment is prepared but must be initiated by a repository owner after the
usage-terms question is resolved. No deployment is started by this project
workflow automatically.

## Limitations

- The free API is rate-limited and provides no uptime guarantee; weather values
  may be delayed or unavailable.
- There is no backend, offline forecast storage, or API credential.
- Public use of the free endpoint for this hiring demonstration remains subject
  to clarification with Open-Meteo.
- The existing white-on-light-blue theme does not meet the documented WCAG AA
  contrast target; this delivery phase did not change the approved design.
