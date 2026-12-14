import * as React from 'react';
import { PaletteMode } from '@mui/material';

export interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
}

export const ThemeModeContext = React.createContext<ThemeModeContextValue>({
  mode: 'light',
  toggleMode: () => {},
});

export const useThemeMode = () => React.useContext(ThemeModeContext);
