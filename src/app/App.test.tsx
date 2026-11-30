import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WeatherProviderError } from '../features/weather/application/weatherProviderError';
import type { WeatherApplicationPorts } from '../features/weather/application/ports/weatherApplicationPorts';
import type { City, WeatherForecast } from '../features/weather/domain/weather';
import { App } from './App';

const szeged: City = {
  id: 719739,
  name: 'Szeged',
  latitude: 46.253,
  longitude: 20.141,
  country: 'Magyarország',
  admin1: 'Csongrád-Csanád',
  timezone: 'Europe/Budapest',
};

const alternateSzeged: City = {
  ...szeged,
  id: 719740,
  latitude: 45.9,
  longitude: 18.2,
  admin1: 'Baranya',
};

const budapest: City = {
  id: 3054643,
  name: 'Budapest',
  latitude: 47.498,
  longitude: 19.04,
  country: 'Magyarország',
  admin1: 'Budapest',
};

const forecast: WeatherForecast = {
  timezone: 'Europe/Budapest',
  current: {
    temperatureC: 0,
    condition: 'clear',
    isDay: true,
    localTime: '2026-11-30T09:00',
  },
  days: [
    {
      date: '2026-11-30',
      condition: 'clear',
      minimumTemperatureC: -1,
      maximumTemperatureC: 3,
      precipitationProbabilityPercent: 0,
    },
    {
      date: '2026-12-01',
      condition: 'mainly-clear',
      minimumTemperatureC: -2,
      maximumTemperatureC: 2,
      precipitationProbabilityPercent: 10,
    },
    {
      date: '2026-12-02',
      condition: 'partly-cloudy',
      minimumTemperatureC: -2,
      maximumTemperatureC: 2,
      precipitationProbabilityPercent: 20,
    },
    {
      date: '2026-12-03',
      condition: 'overcast',
      minimumTemperatureC: -1,
      maximumTemperatureC: 4,
      precipitationProbabilityPercent: 30,
    },
    {
      date: '2026-12-04',
      condition: 'fog',
      minimumTemperatureC: 0,
      maximumTemperatureC: 5,
      precipitationProbabilityPercent: 40,
    },
    {
      date: '2026-12-05',
      condition: 'rain',
      minimumTemperatureC: 1,
      maximumTemperatureC: 6,
      precipitationProbabilityPercent: 50,
    },
    {
      date: '2026-12-06',
      condition: 'thunderstorm',
      minimumTemperatureC: null,
      maximumTemperatureC: null,
      precipitationProbabilityPercent: null,
    },
  ],
};

function createPorts(
  selectedCity: City | null = null,
  searchCities: WeatherApplicationPorts['citySearch']['searchCities'] = () =>
    Promise.resolve([szeged, alternateSzeged]),
): WeatherApplicationPorts {
  return {
    citySearch: { searchCities },
    forecast: { getWeatherForecast: vi.fn(() => Promise.resolve(forecast)) },
    selectedCityStore: {
      readSelectedCity: () => selectedCity,
      saveSelectedCity: vi.fn(() => true),
    },
  };
}

function waitForSearchDebounce() {
  return new Promise<void>((resolve) => window.setTimeout(resolve, 350));
}

afterEach(() => {
  cleanup();
});

describe('Weather application UI', () => {
  it('opens search first, requires explicit selection, renders forecast, and allows reopening', async () => {
    const user = userEvent.setup();
    const getWeatherForecast = vi.fn(() => Promise.resolve(forecast));
    const saveSelectedCity = vi.fn(() => true);
    const ports = createPorts();
    ports.forecast.getWeatherForecast = getWeatherForecast;
    ports.selectedCityStore.saveSelectedCity = saveSelectedCity;

    render(<App ports={ports} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(getWeatherForecast).not.toHaveBeenCalled();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    await user.type(
      screen.getByRole('textbox', { name: 'Település neve' }),
      'Szeged',
    );
    await waitForSearchDebounce();

    const results = await screen.findAllByRole('button', { name: /Szeged/ });
    expect(results).toHaveLength(2);
    expect(
      screen.getByRole('button', { name: /Szeged.*Csongrád-Csanád/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Szeged.*Baranya/ }),
    ).toBeInTheDocument();
    expect(getWeatherForecast).not.toHaveBeenCalled();

    await user.keyboard('{Tab}');
    const firstResult = screen.getByRole('button', {
      name: /Szeged.*Csongrád-Csanád/,
    });
    expect(firstResult).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(
      await screen.findByRole('button', {
        name: 'Település módosítása: Szeged',
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText('0 °C')).toBeInTheDocument();
    expect(screen.getAllByText('Tiszta idő')).toHaveLength(2);
    expect(
      screen.getByRole('heading', { name: '7 napos előrejelzés' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(7);
    expect(screen.getByText('-1 °C / 3 °C')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    expect(getWeatherForecast).toHaveBeenCalledWith(
      { latitude: szeged.latitude, longitude: szeged.longitude },
      expect.any(AbortSignal),
    );
    expect(saveSelectedCity).toHaveBeenCalledWith(szeged);

    await user.click(
      screen.getByRole('button', { name: 'Település módosítása: Szeged' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      screen.getByRole('button', { name: 'Település módosítása: Szeged' }),
    ).toHaveFocus();
  });

  it('restores a saved city and provides empty, error, and retry search states', async () => {
    const user = userEvent.setup();
    let errorSearchCount = 0;
    const searchCities = vi.fn((query: string) => {
      if (query === 'Nope') return Promise.resolve([]);
      if (query === 'Error' && errorSearchCount === 0) {
        errorSearchCount += 1;
        return Promise.reject(
          new WeatherProviderError(
            'invalid-response',
            'Search response could not be read.',
          ),
        );
      }
      return Promise.resolve([szeged]);
    });

    render(<App ports={createPorts(budapest, searchCities)} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      await screen.findByRole('button', {
        name: 'Település módosítása: Budapest',
      }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Település módosítása: Budapest' }),
    );
    await user.type(
      screen.getByRole('textbox', { name: 'Település neve' }),
      'Nope',
    );
    await waitForSearchDebounce();
    expect(
      await screen.findByText('Nem találtunk ilyen települést.'),
    ).toBeInTheDocument();

    await user.clear(screen.getByRole('textbox', { name: 'Település neve' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Település neve' }),
      'Error',
    );
    await waitForSearchDebounce();
    expect(
      await screen.findByText(/A keresés most nem sikerült/),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Újra' }));
    expect(
      await screen.findByRole('button', { name: /Szeged.*Csongrád-Csanád/ }),
    ).toBeInTheDocument();
  });

  it('shows forecast loading, then offers an explicit retry after an initial failure', async () => {
    const user = userEvent.setup();
    let attempts = 0;
    const ports = createPorts(budapest);
    ports.forecast.getWeatherForecast = vi.fn(() => {
      attempts += 1;
      return attempts === 1
        ? Promise.reject(
            new WeatherProviderError(
              'invalid-response',
              'Forecast response could not be read.',
            ),
          )
        : Promise.resolve(forecast);
    });

    render(<App ports={ports} />);

    expect(
      screen.getByRole('status', { name: 'Időjárás betöltése' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Az időjárási adatok most nem érhetők el.',
    );
    await user.click(screen.getByRole('button', { name: 'Újra' }));
    expect(
      await screen.findByRole('heading', { name: '7 napos előrejelzés' }),
    ).toBeInTheDocument();
    expect(attempts).toBe(2);
  });

  it('shows an actionable empty screen after closing the initial dialog', async () => {
    const user = userEvent.setup();
    const getWeatherForecast = vi.fn(() => Promise.resolve(forecast));
    const ports = createPorts();
    ports.forecast.getWeatherForecast = getWeatherForecast;
    render(<App ports={ports} />);

    await user.click(screen.getByRole('button', { name: 'Bezárás' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );

    expect(
      screen.getByText('Nincs kiválasztott település'),
    ).toBeInTheDocument();
    expect(getWeatherForecast).not.toHaveBeenCalled();
    await user.click(
      screen.getByRole('button', { name: 'Település keresése' }),
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
