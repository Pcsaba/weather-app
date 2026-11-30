import { useEffect, useRef } from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  TextField,
  Typography,
} from '@mui/material';
import type { City } from '../domain/weather';
import { getCityLocationLabel } from './weatherPresentation';

type CitySearchDialogProps = {
  open: boolean;
  searchTerm: string;
  cities: City[];
  isBelowSearchThreshold: boolean;
  isDebouncing: boolean;
  isFetching: boolean;
  isError: boolean;
  onSearchTermChange: (value: string) => void;
  onSelectCity: (city: City) => void;
  onClose: () => void;
  onRetry: () => void;
};

export function CitySearchDialog({
  open,
  searchTerm,
  cities,
  isBelowSearchThreshold,
  isDebouncing,
  isFetching,
  isError,
  onSearchTermChange,
  onSelectCity,
  onClose,
  onRetry,
}: CitySearchDialogProps) {
  const searchInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) searchInput.current?.focus();
  }, [open]);

  const isSearching = isDebouncing || isFetching;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="city-search-title"
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      <DialogTitle id="city-search-title">Válassz települést</DialogTitle>
      <DialogContent>
        <TextField
          inputRef={searchInput}
          autoFocus
          fullWidth
          margin="dense"
          label="Település neve"
          placeholder="Például: Szeged"
          value={searchTerm}
          onChange={(event) => onSearchTermChange(event.target.value)}
          slotProps={{ htmlInput: { 'aria-describedby': 'city-search-help' } }}
        />
        <Typography
          id="city-search-help"
          variant="body2"
          sx={{ mt: 0.75, color: 'text.secondary' }}
        >
          Írj be legalább két karaktert. A találatok a régióval és az országgal
          együtt jelennek meg.
        </Typography>

        {isSearching && (
          <div
            role="status"
            aria-live="polite"
            style={{ minHeight: 76, display: 'grid', placeItems: 'center' }}
          >
            <CircularProgress size={26} aria-label="Települések keresése" />
          </div>
        )}

        {!isSearching && isError && (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={onRetry}>
                Újra
              </Button>
            }
            sx={{ mt: 2 }}
          >
            A keresés most nem sikerült. Ellenőrizd a kapcsolatot, majd próbáld
            újra.
          </Alert>
        )}

        {!isSearching &&
          !isError &&
          !isBelowSearchThreshold &&
          cities.length === 0 && (
            <Typography role="status" sx={{ py: 3, color: 'text.secondary' }}>
              Nem találtunk ilyen települést.
            </Typography>
          )}

        {!isSearching && cities.length > 0 && (
          <List
            aria-label="Települések keresési találatai"
            disablePadding
            sx={{ mt: 1 }}
          >
            {cities.map((city) => {
              const location = getCityLocationLabel(city);
              const detail = location || 'Helyadat nem érhető el';

              return (
                <ListItem
                  key={`${city.id}-${city.latitude}-${city.longitude}`}
                  disablePadding
                >
                  <ListItemButton
                    onClick={() => onSelectCity(city)}
                    sx={{ borderRadius: 1.5 }}
                  >
                    <ListItemText primary={city.name} secondary={detail} />
                  </ListItemButton>
                </ListItem>
              );
            })}
          </List>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Bezárás</Button>
      </DialogActions>
    </Dialog>
  );
}
