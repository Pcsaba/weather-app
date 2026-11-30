import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createTemperatureChartData } from './temperatureChartData';
import { TemperatureTooltip } from './TemperatureChart';
import type { DailyForecast } from '../domain/weather';

const days: DailyForecast[] = [
  {
    date: '2026-11-30',
    condition: 'clear',
    minimumTemperatureC: -1,
    maximumTemperatureC: 0,
    precipitationProbabilityPercent: 0,
  },
  {
    date: '2026-12-01',
    condition: 'rain',
    minimumTemperatureC: null,
    maximumTemperatureC: null,
    precipitationProbabilityPercent: null,
  },
];

describe('temperature chart tooltip', () => {
  it('shows the selected day and all existing domain values', () => {
    render(
      <TemperatureTooltip
        active
        activeIndex="0"
        data={createTemperatureChartData(days)}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Hétfő, november 30., 2026',
    );
    expect(screen.getByText('Maximumhőmérséklet: 0 °C')).toBeInTheDocument();
    expect(screen.getByText('Minimum: -1 °C')).toBeInTheDocument();
    expect(screen.getByText('Csapadék valószínűsége: 0%')).toBeInTheDocument();
    expect(screen.getByText('Tiszta idő')).toBeInTheDocument();
  });

  it('does not show a tooltip for missing maximum data', () => {
    const { container } = render(
      <TemperatureTooltip
        active
        activeIndex="1"
        data={createTemperatureChartData(days)}
      />,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
