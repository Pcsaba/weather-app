import { AppProviders } from './AppProviders';
import { weatherApplicationPorts } from './compositionRoot';
import type { WeatherApplicationPorts } from '../features/weather/application/ports/weatherApplicationPorts';
import { useWeatherApplication } from '../features/weather/orchestration/useWeatherApplication';
import { WeatherDashboard } from '../features/weather/presentation/WeatherDashboard';

function WeatherApplication({ ports }: { ports: WeatherApplicationPorts }) {
  const application = useWeatherApplication(ports);

  return <WeatherDashboard application={application} />;
}

export function App({
  ports = weatherApplicationPorts,
}: { ports?: WeatherApplicationPorts } = {}) {
  return (
    <AppProviders>
      <WeatherApplication ports={ports} />
    </AppProviders>
  );
}
