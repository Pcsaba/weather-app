import { Box, Typography } from '@mui/material';
import {
  Area,
  CartesianGrid,
  LabelList,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import type { DailyForecast } from '../domain/weather';
import {
  formatCalendarDate,
  formatForecastDay,
  formatProbability,
  formatTemperature,
  getConditionLabel,
} from './weatherPresentation';
import {
  createTemperatureChartData,
  type TemperatureChartDatum,
} from './temperatureChartData';

export function TemperatureTooltip({
  active,
  activeIndex,
  data,
}: {
  active: boolean;
  activeIndex: TooltipContentProps['activeIndex'];
  data: readonly TemperatureChartDatum[];
}) {
  const index =
    typeof activeIndex === 'string' && /^\d+$/.test(activeIndex)
      ? Number(activeIndex)
      : -1;
  const datum = data[index];
  if (!active || !datum || datum.maximumTemperatureC === null) {
    return null;
  }

  return (
    <Box className="temperature-chart-tooltip" role="status">
      <Typography component="p" variant="body2" sx={{ fontWeight: 700 }}>
        {formatForecastDay(datum.date)}, {formatCalendarDate(datum.date)},{' '}
        {datum.date.slice(0, 4)}
      </Typography>
      <Typography component="p" variant="body2">
        Maximumhőmérséklet: {formatTemperature(datum.maximumTemperatureC)}
      </Typography>
      <Typography component="p" variant="body2">
        Minimum: {formatTemperature(datum.minimumTemperatureC)}
      </Typography>
      <Typography component="p" variant="body2">
        Csapadék valószínűsége:{' '}
        {formatProbability(datum.precipitationProbabilityPercent)}
      </Typography>
      <Typography component="p" variant="body2">
        {getConditionLabel(datum.condition)}
      </Typography>
    </Box>
  );
}

export function TemperatureChart({ days }: { days: readonly DailyForecast[] }) {
  const data = createTemperatureChartData(days);
  const hasMaximum = data.some((day) => day.maximumTemperatureC !== null);

  return (
    <section
      className="temperature-chart"
      aria-labelledby="temperature-chart-title"
    >
      <Typography
        component="h3"
        variant="subtitle2"
        id="temperature-chart-title"
      >
        Maximumhőmérséklet
      </Typography>
      {hasMaximum ? (
        <div
          className="temperature-chart-plot"
          role="group"
          aria-label="A hét nap napi maximumhőmérséklete Celsius-fokban"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 28, right: 18, bottom: 4, left: 4 }}
            >
              <defs>
                <linearGradient
                  id="temperature-chart-fill"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    className="temperature-chart-gradient-start"
                  />
                  <stop
                    offset="100%"
                    className="temperature-chart-gradient-end"
                  />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(255, 255, 255, 0.2)"
                strokeDasharray="3 6"
                vertical={false}
              />
              <XAxis
                dataKey="weekdayShort"
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'currentColor', fontSize: 12, fontWeight: 400 }}
                tickMargin={12}
                interval={0}
                minTickGap={0}
              />
              <YAxis
                dataKey="maximumTemperatureC"
                domain={['dataMin - 2', 'dataMax + 2']}
                allowDecimals={false}
                tickCount={5}
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'currentColor', fontSize: 12, fontWeight: 400 }}
                tickFormatter={(value: number) => `${value}°`}
                width={42}
              />
              <Tooltip
                content={(props) => (
                  <TemperatureTooltip
                    active={props.active}
                    activeIndex={props.activeIndex}
                    data={data}
                  />
                )}
                cursor={{ stroke: 'rgba(255, 255, 255, 0.55)' }}
                isAnimationActive={false}
              />
              <Area
                type="monotone"
                dataKey="maximumTemperatureC"
                stroke="none"
                fill="url(#temperature-chart-fill)"
                connectNulls={false}
                dot={false}
                activeDot={false}
                isAnimationActive={false}
              />
              <Line
                type="monotone"
                dataKey="maximumTemperatureC"
                name="Maximumhőmérséklet"
                stroke="currentColor"
                strokeWidth={2.25}
                strokeLinecap="round"
                strokeLinejoin="round"
                dot={{ r: 2.5, fill: 'currentColor', strokeWidth: 0 }}
                activeDot={{ r: 4.5, fill: 'currentColor', stroke: 'none' }}
                connectNulls={false}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="maximumTemperatureC"
                  position="top"
                  offset={12}
                  fill="currentColor"
                  fontSize={12}
                  fontWeight={400}
                  formatter={(value) =>
                    typeof value === 'number' ? `${Math.round(value)}°` : ''
                  }
                />
              </Line>
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <Typography className="temperature-chart-empty" role="status">
          A maximumhőmérséklet adatai nem érhetők el.
        </Typography>
      )}
    </section>
  );
}
