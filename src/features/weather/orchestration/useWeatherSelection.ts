import { useState } from 'react';
import type { City } from '../domain/weather';
import type { SelectedCityStore } from '../application/ports/selectedCityStore';

function readSelectedCity(store: SelectedCityStore): City | null {
  try {
    return store.readSelectedCity();
  } catch {
    return null;
  }
}

export function useWeatherSelection(store: SelectedCityStore) {
  const [selectedCity, setSelectedCity] = useState(() =>
    readSelectedCity(store),
  );
  const [isCityDialogOpen, setCityDialogOpen] = useState(
    () => selectedCity === null,
  );

  function selectCity(city: City) {
    setSelectedCity(city);
    setCityDialogOpen(false);

    try {
      store.saveSelectedCity(city);
    } catch {
      // Keep the explicit selection usable for the current session.
    }
  }

  return {
    selectedCity,
    isCityDialogOpen,
    openCityDialog: () => setCityDialogOpen(true),
    closeCityDialog: () => setCityDialogOpen(false),
    selectCity,
  };
}
