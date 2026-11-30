import {
  Alert,
  Box,
  Button,
  Container,
  Skeleton,
  Typography,
} from '@mui/material';
import './weatherDashboard.css';
import type { City, DailyForecast } from '../domain/weather';
import type { useWeatherApplication } from '../orchestration/useWeatherApplication';
import { WeatherProviderError } from '../application/weatherProviderError';
import { CitySearchDialog } from './CitySearchDialog';
import { TemperatureChart } from './TemperatureChart';
import {
  formatCalendarDate,
  formatForecastDay,
  formatProbability,
  formatTemperature,
  getConditionLabel,
  getConditionSymbol,
  getCityLocationLabel,
} from './weatherPresentation';

type WeatherApplicationState = ReturnType<typeof useWeatherApplication>;

type WeatherDashboardProps = {
  application: WeatherApplicationState;
};

function getErrorMessage(error: Error | null): string {
  if (error instanceof WeatherProviderError) {
    if (error.kind === 'network' || error.kind === 'timeout') {
      return 'Nem sikerült kapcsolódni az időjárás-szolgáltatáshoz.';
    }
    if (error.kind === 'aborted') return 'A lekérés megszakadt.';
  }

  return 'Az időjárási adatok most nem érhetők el. Próbáld újra később.';
}

function ForecastDayRow({
  day,
  isToday,
}: {
  day: DailyForecast;
  isToday: boolean;
}) {
  const label = formatForecastDay(day.date);
  const condition = getConditionLabel(day.condition);

  return (
    <li
      className={isToday ? 'forecast-row forecast-row-today' : 'forecast-row'}
      aria-current={isToday ? 'date' : undefined}
    >
      <div className="forecast-day">
        <Typography component="span" variant="body1" sx={{ fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography
          component="span"
          variant="caption"
          className="forecast-date"
        >
          {formatCalendarDate(day.date)}
        </Typography>
      </div>
      <span className="forecast-condition" title={condition}>
        <span className="forecast-condition-icon" aria-hidden="true">
          {getConditionSymbol(day.condition)}
        </span>
        <span className="forecast-condition-label visually-hidden-mobile">
          {condition}
        </span>
      </span>
      <Typography component="span" variant="body2" className="forecast-rain">
        <span aria-hidden="true">☂</span>{' '}
        <span className="visually-hidden">Csapadék valószínűsége: </span>
        {formatProbability(day.precipitationProbabilityPercent)}
      </Typography>
      <Typography
        component="span"
        variant="body2"
        className="forecast-temperatures"
      >
        <span className="visually-hidden">
          Minimum és maximum hőmérséklet:{' '}
        </span>
        <span className="forecast-minimum">
          {formatTemperature(day.minimumTemperatureC)}
        </span>
        <span aria-hidden="true">/</span>
        <span className="forecast-maximum">
          {formatTemperature(day.maximumTemperatureC)}
        </span>
      </Typography>
    </li>
  );
}

function ForecastContent({ application }: WeatherDashboardProps) {
  const { selectedCity, forecast } = application;
  const days = forecast.data?.days.slice(0, 7) ?? [];
  const today = forecast.data?.current.localTime.slice(0, 10);

  if (!selectedCity) {
    return (
      <div className="empty-state">
        <Typography variant="h5" component="h2">
          Válassz települést az időjárás megtekintéséhez
        </Typography>
        <Button variant="outlined" onClick={application.openCityDialog}>
          Település keresése
        </Button>
      </div>
    );
  }

  if (forecast.isPending || (forecast.isFetching && !forecast.data)) {
    return (
      <div
        className="forecast-loading"
        role="status"
        aria-label="Időjárás betöltése"
      >
        <Skeleton variant="text" width="45%" height={36} />
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} variant="rounded" height={44} />
        ))}
        <Skeleton variant="rounded" className="loading-chart" />
      </div>
    );
  }

  if (forecast.isError && !forecast.data) {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            size="small"
            onClick={() => void forecast.refetch()}
          >
            Újra
          </Button>
        }
      >
        {getErrorMessage(forecast.error)}
      </Alert>
    );
  }

  if (!forecast.data) return null;

  return (
    <>
      <div className="forecast-heading">
        <div>
          <Typography component="h2" variant="h6" id="forecast-title">
            7 napos előrejelzés
          </Typography>
          {forecast.isFetching && (
            <Typography variant="caption" role="status" aria-live="polite">
              Adatok frissítése…
            </Typography>
          )}
        </div>
        {forecast.isRefetchError && (
          <Alert severity="warning" sx={{ py: 0, alignItems: 'center' }}>
            A frissítés nem sikerült. A legutóbbi adatok láthatók.
          </Alert>
        )}
      </div>
      {days.length === 0 ? (
        <Typography role="status" sx={{ py: 3 }}>
          Ehhez a településhez most nincs előrejelzés.
        </Typography>
      ) : (
        <ul className="forecast-list" aria-labelledby="forecast-title">
          {days.map((day) => (
            <ForecastDayRow
              key={day.date}
              day={day}
              isToday={day.date === today}
            />
          ))}
        </ul>
      )}
      {days.length > 0 && <TemperatureChart days={days} />}
    </>
  );
}

function CurrentWeather({ application }: WeatherDashboardProps) {
  const { selectedCity, forecast } = application;

  if (!selectedCity) {
    return (
      <section className="current-weather" aria-labelledby="current-title">
        <Typography id="current-title" variant="overline">
          Város neve
        </Typography>
        <Typography variant="body1">Nincs kiválasztott település</Typography>
      </section>
    );
  }

  const location = getCityLocationLabel(selectedCity);
  const current = forecast.data?.current;

  return (
    <section className="current-weather" aria-labelledby="current-title">
      <Typography id="current-title" variant="overline">
        Város neve
      </Typography>
      <Button
        className="city-select-trigger"
        onClick={application.openCityDialog}
        aria-haspopup="dialog"
        aria-expanded={application.isCityDialogOpen}
        aria-label={`Település módosítása: ${selectedCity.name}`}
        sx={{
          display: 'flex',
          justifyContent: 'flex-start',
          gap: 1.5,
          minWidth: 0,
          p: 0,
          color: 'inherit',
          fontSize: { xs: '1.75rem', sm: '2rem' },
          fontWeight: 400,
          lineHeight: 1.3,
          textAlign: 'left',
          textTransform: 'none',
        }}
      >
        {selectedCity.name}
        <svg
          className="city-select-chevron"
          aria-hidden="true"
          focusable="false"
          viewBox="0 0 24 24"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </Button>
      {location && <Typography variant="body2">{location}</Typography>}
      {current ? (
        <>
          <Typography
            component="p"
            sx={{
              mt: { xs: 1.5, sm: 2.75 },
              fontSize: { xs: '3rem', sm: '4rem', md: '4.8rem' },
              fontWeight: 300,
              lineHeight: 1.05,
            }}
          >
            {formatTemperature(current.temperatureC)}
          </Typography>
          <Typography className="current-condition" component="p">
            <span className="current-weather-icon" aria-hidden="true">
              {getConditionSymbol(current.condition)}
            </span>{' '}
            {getConditionLabel(current.condition)}
          </Typography>
        </>
      ) : forecast.isError ? (
        <Typography className="current-condition" component="p" role="status">
          Az aktuális adatok nem érhetők el.
        </Typography>
      ) : (
        <div className="current-placeholder" aria-hidden="true">
          <Skeleton variant="text" width={170} height={76} />
          <Skeleton variant="text" width={120} />
        </div>
      )}
    </section>
  );
}

export function WeatherDashboard({ application }: WeatherDashboardProps) {
  const { search, searchTerm, setSearchTerm } = application;
  const dialogOpen = application.isCityDialogOpen;
  const cities = search.cities;

  function chooseCity(city: City) {
    setSearchTerm('');
    application.selectCity(city);
  }

  return (
    <Box
      className="weather-page"
      sx={{
        color: 'common.white',
        background: (theme) =>
          `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.primary.light} 100%)`,
      }}
    >
      <Container maxWidth="lg" className="weather-shell">
        <main className="weather-layout">
          <CurrentWeather application={application} />
          <section
            className="forecast-section"
            aria-label="Település előrejelzése"
          >
            <ForecastContent application={application} />
          </section>
        </main>
        <footer className="app-footer">
          <Typography component="p" variant="caption">
            Pfeiffer Csaba
          </Typography>
          <Typography component="p" variant="caption">
            Időjárási adatok:{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
              Open-Meteo.com
            </a>
            {' · '}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0 (adatok átalakítva)
            </a>
            {' · '}Helyadatok:{' '}
            <a
              href="https://www.geonames.org/"
              target="_blank"
              rel="noreferrer"
            >
              GeoNames
            </a>
          </Typography>
        </footer>
      </Container>
      <CitySearchDialog
        open={dialogOpen}
        searchTerm={searchTerm}
        cities={cities}
        isBelowSearchThreshold={search.isBelowSearchThreshold}
        isDebouncing={search.isDebouncing}
        isFetching={search.isFetching}
        isError={search.isError}
        onSearchTermChange={setSearchTerm}
        onSelectCity={chooseCity}
        onClose={application.closeCityDialog}
        onRetry={() => void search.refetch()}
      />
    </Box>
  );
}
