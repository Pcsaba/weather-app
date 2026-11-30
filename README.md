# Weather App

A React and TypeScript weather dashboard foundation. The interface and data
features are delivered in later, owner-approved phases.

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
  TanStack Query providers.
- `src/test/` contains the shared Vitest and MSW setup.
- Weather and city features will be added in their own feature folders after
  this foundation phase.

The app will use Open-Meteo geocoding and forecast services in later phases.
Attribution and usage limitations will be documented with that integration.
This project is not an official Medicare product.
