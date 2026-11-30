import { expect, test, type Page, type Route } from '@playwright/test';

const szeged = {
  id: 719739,
  name: 'Szeged',
  latitude: 46.253,
  longitude: 20.141,
  country: 'Magyarország',
  admin1: 'Csongrád-Csanád',
  timezone: 'Europe/Budapest',
};

const budapest = {
  id: 3054643,
  name: 'Budapest',
  latitude: 47.498,
  longitude: 19.04,
  country: 'Magyarország',
  admin1: 'Budapest',
  timezone: 'Europe/Budapest',
};

const forecastResponse = {
  timezone: 'Europe/Budapest',
  current_units: { temperature_2m: '°C' },
  daily_units: {
    temperature_2m_min: '°C',
    temperature_2m_max: '°C',
    precipitation_probability_max: '%',
  },
  current: {
    time: '2026-11-30T09:00',
    temperature_2m: 12.5,
    weather_code: 0,
    is_day: 1,
  },
  daily: {
    time: [
      '2026-11-30',
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ],
    weather_code: [0, 1, 2, 3, 45, 61, 95],
    temperature_2m_min: [5, 4, 3, 2, 1, 0, -1],
    temperature_2m_max: [14, 13, 12, 11, 10, 9, 8],
    precipitation_probability_max: [0, 10, 20, 30, 40, 50, 60],
  },
};

type FixtureOptions = {
  noMatches?: boolean;
  failFirstSearch?: boolean;
  failFirstForecast?: boolean;
};

async function installApiFixtures(page: Page, options: FixtureOptions = {}) {
  let searchFailed = false;
  let forecastFailed = false;

  await page.route(
    /^https:\/\/(?:[a-z\d-]+\.)*open-meteo\.com\//i,
    async (route: Route) => route.abort(),
  );

  await page.route(
    'https://geocoding-api.open-meteo.com/v1/search**',
    async (route: Route) => {
      const query = new URL(route.request().url()).searchParams.get('name');

      if (options.failFirstSearch && query === 'Error' && !searchFailed) {
        searchFailed = true;
        await route.fulfill({ status: 400, json: { error: true } });
        return;
      }

      if (options.noMatches && query === 'Nowhere') {
        await route.fulfill({ json: {} });
        return;
      }

      const results = query?.toLowerCase().startsWith('buda')
        ? [budapest]
        : [szeged];
      await route.fulfill({ json: { results } });
    },
  );

  await page.route(
    'https://api.open-meteo.com/v1/forecast**',
    async (route: Route) => {
      if (options.failFirstForecast && !forecastFailed) {
        forecastFailed = true;
        await route.fulfill({ status: 400, json: { error: true } });
        return;
      }

      await route.fulfill({ json: forecastResponse });
    },
  );
}

async function searchFor(page: Page, query: string) {
  await page.getByRole('combobox', { name: 'Település neve' }).fill(query);
}

test('opens search for a new visitor and leaves a working empty state without a selection', async ({
  page,
}) => {
  let forecastRequests = 0;
  await installApiFixtures(page);
  await page.route(
    'https://api.open-meteo.com/v1/forecast**',
    async (route) => {
      forecastRequests += 1;
      await route.fulfill({ json: forecastResponse });
    },
  );

  await page.goto('./');

  await expect(
    page.getByRole('dialog', { name: 'Válassz települést' }),
  ).toBeVisible();
  await expect(
    page.getByRole('combobox', { name: 'Település neve' }),
  ).toBeFocused();
  expect(forecastRequests).toBe(0);
  await expect.poll(() => page.evaluate(() => localStorage.length)).toBe(0);

  await page.getByRole('button', { name: 'Bezárás' }).click();
  await expect(page.getByText('Nincs kiválasztott település')).toBeVisible();
  await page.getByRole('button', { name: 'Település keresése' }).click();
  await expect(
    page.getByRole('dialog', { name: 'Válassz települést' }),
  ).toBeVisible();
  expect(forecastRequests).toBe(0);
});

test('selects a city with the mouse, displays weather and chart, and restores it after reload', async ({
  page,
}) => {
  await installApiFixtures(page);
  await page.goto('./');
  await searchFor(page, 'Szeged');
  await page.getByRole('option', { name: /Szeged.*Csongrád-Csanád/ }).click();

  await expect(
    page.getByRole('button', { name: 'Település módosítása: Szeged' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Város neve' }).getByText('13 °C'),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: '7 napos előrejelzés' }),
  ).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await expect(
    page.getByRole('heading', { name: 'Maximumhőmérséklet' }),
  ).toBeVisible();
  await expect(
    page.getByRole('group', {
      name: 'A hét nap napi maximumhőmérséklete Celsius-fokban',
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Open-Meteo.com' }),
  ).toHaveAttribute('href', 'https://open-meteo.com/');
  await expect(
    page.getByRole('link', { name: 'CC BY 4.0 (adatok átalakítva)' }),
  ).toHaveAttribute('href', 'https://creativecommons.org/licenses/by/4.0/');

  await page.reload();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Település módosítása: Szeged' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Város neve' }).getByText('13 °C'),
  ).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(7);
});

test('supports keyboard selection and switching the selected city', async ({
  page,
}) => {
  await installApiFixtures(page);
  await page.goto('./');
  await searchFor(page, 'Szeged');
  await expect(
    page.getByRole('option', { name: /Szeged.*Csongrád-Csanád/ }),
  ).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Település neve' })
    .press('ArrowDown');
  await page.getByRole('combobox', { name: 'Település neve' }).press('Enter');
  await expect(
    page.getByRole('button', { name: 'Település módosítása: Szeged' }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Település módosítása: Szeged' })
    .click();
  await searchFor(page, 'Budapest');
  await page.getByRole('option', { name: /Budapest.*Magyarország/ }).click();
  await expect(
    page.getByRole('button', { name: 'Település módosítása: Budapest' }),
  ).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Város neve' }).getByText('13 °C'),
  ).toBeVisible();
});

test('handles empty and failed searches and a forecast error with retry', async ({
  page,
}) => {
  await installApiFixtures(page, {
    noMatches: true,
    failFirstSearch: true,
    failFirstForecast: true,
  });
  await page.goto('./');

  await searchFor(page, 'Nowhere');
  await expect(page.getByRole('status')).toContainText(
    'Nem találtunk ilyen települést.',
  );

  await searchFor(page, 'Error');
  await expect(page.getByRole('alert')).toContainText(
    'A keresés most nem sikerült.',
  );
  await page.getByRole('button', { name: 'Újra' }).click();
  await page.getByRole('option', { name: /Szeged.*Csongrád-Csanád/ }).click();

  await expect(page.getByRole('alert')).toContainText(
    'Az időjárási adatok most nem érhetők el.',
  );
  await page.getByRole('button', { name: 'Újra' }).click();
  await expect(
    page.getByRole('heading', { name: '7 napos előrejelzés' }),
  ).toBeVisible();
});

test('keeps the dashboard usable at a narrow mobile viewport', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await installApiFixtures(page);
  await page.goto('./');
  await searchFor(page, 'Szeged');
  await page.getByRole('option', { name: /Szeged.*Csongrád-Csanád/ }).click();

  await expect(page.getByRole('listitem')).toHaveCount(7);
  await expect(
    page.getByRole('group', {
      name: 'A hét nap napi maximumhőmérséklete Celsius-fokban',
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    ),
  ).toBe(0);
});
