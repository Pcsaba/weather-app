import Autocomplete from '@mui/material/Autocomplete';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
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
  const isSearching = isDebouncing || isFetching;
  const options =
    isSearching || isError || isBelowSearchThreshold ? [] : cities;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="city-search-title"
      fullWidth
      maxWidth="sm"
      scroll="paper"
      slotProps={{
        paper: {
          className: 'city-search-dialog-paper',
          sx: {
            borderRadius: 3,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            maxHeight: 'calc(100dvh - 24px)',
            overflow: 'hidden',
            m: 1.5,
            '@media (max-height: 520px)': {
              maxHeight: 'calc(100dvh - 16px)',
              m: 1,
            },
          },
        },
      }}
    >
      <DialogTitle
        id="city-search-title"
        sx={{
          flex: '0 0 auto',
          '@media (max-height: 520px)': { py: 1 },
        }}
      >
        Válassz települést
      </DialogTitle>
      <DialogContent
        className="city-search-dialog-content"
        sx={{
          flex: '1 1 auto',
          minHeight: 0,
          overflow: 'hidden',
          px: { xs: 2, sm: 3 },
          py: 2,
          '@media (max-height: 520px)': { py: 1 },
        }}
      >
        <Autocomplete
          autoHighlight={false}
          clearOnBlur={false}
          clearText="Keresés törlése"
          disablePortal={false}
          filterOptions={(availableCities) => availableCities}
          forcePopupIcon={false}
          fullWidth
          getOptionLabel={(city) => city.name}
          getOptionKey={(city) =>
            `${city.id}-${city.latitude}-${city.longitude}`
          }
          inputValue={searchTerm}
          open={options.length > 0}
          options={options}
          onChange={(_, city) => {
            if (city) onSelectCity(city);
          }}
          onInputChange={(_, value, reason) => {
            if (reason === 'input' || reason === 'clear') {
              onSearchTermChange(value);
            }
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.defaultMuiPrevented = true;
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              autoFocus
              fullWidth
              margin="dense"
              label="Település neve"
              placeholder="Például: Szeged"
              slotProps={{
                ...params.slotProps,
                htmlInput: {
                  ...params.slotProps.htmlInput,
                  'aria-describedby': 'city-search-help',
                },
              }}
            />
          )}
          renderOption={(optionProps, city) => {
            const { key, ...optionElementProps } = optionProps;
            const location = getCityLocationLabel(city);

            return (
              <li key={key} {...optionElementProps}>
                <ListItemText
                  primary={city.name}
                  secondary={location || 'Helyadat nem érhető el'}
                />
              </li>
            );
          }}
          slotProps={{
            listbox: {
              className: 'city-search-options',
              'aria-label': 'Települések keresési találatai',
              sx: {
                maxHeight: 'min(320px, 40dvh)',
                overflowX: 'hidden',
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                scrollbarGutter: 'stable',
              },
            },
            paper: {
              className: 'city-search-options-paper',
              sx: { overflow: 'hidden' },
            },
            popper: { className: 'city-search-options-popper' },
          }}
          value={null}
        />
        <Typography
          id="city-search-help"
          className="city-search-help"
          variant="body2"
          sx={{ mt: 0.75, color: 'text.secondary' }}
        >
          Írj be legalább két karaktert. A találatok a régióval és az országgal
          együtt jelennek meg.
        </Typography>

        {isSearching && (
          <div
            className="city-search-progress"
            role="status"
            aria-live="polite"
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
      </DialogContent>
      <DialogActions
        sx={{
          flex: '0 0 auto',
          px: 3,
          pb: 2.5,
          '@media (max-height: 520px)': { py: 1 },
        }}
      >
        <Button onClick={onClose}>Bezárás</Button>
      </DialogActions>
    </Dialog>
  );
}
