import * as React from 'react';
import { createTheme, CssBaseline, ThemeProvider, PaletteMode } from '@mui/material';

interface ThemeModeContextValue {
  mode: PaletteMode;
  toggleMode: () => void;
}

const ThemeModeContext = React.createContext<ThemeModeContextValue>({
  mode: 'light',
  toggleMode: () => {},
});

const THEME_STORAGE_KEY = 'splitflow_theme_mode';

export const useThemeMode = () => React.useContext(ThemeModeContext);

export const AppThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [mode, setMode] = React.useState<PaletteMode>(() => {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  });

  const toggleMode = React.useCallback(() => {
    setMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  }, []);

  const theme = React.useMemo(
    () =>
      createTheme({
        palette: {
          mode,
          primary: {
            main: mode === 'light' ? '#4F46E5' : '#818CF8',
            light: '#818CF8',
            dark: '#3730A3',
          },
          secondary: {
            main: '#0EA5E9',
          },
          success: {
            main: '#10B981',
            light: '#34D399',
            dark: '#059669',
          },
          error: {
            main: '#EF4444',
            light: '#F87171',
            dark: '#DC2626',
          },
          warning: {
            main: '#F59E0B',
          },
          background:
            mode === 'light'
              ? { default: '#F8FAFC', paper: '#FFFFFF' }
              : { default: '#0B1120', paper: '#111827' },
          divider: mode === 'light' ? '#E2E8F0' : 'rgba(148, 163, 184, 0.16)',
        },
        shape: {
          borderRadius: 12,
        },
        typography: {
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
          h4: { fontWeight: 700, letterSpacing: '-0.02em' },
          h5: { fontWeight: 700, letterSpacing: '-0.015em' },
          h6: { fontWeight: 700, letterSpacing: '-0.01em' },
          button: { fontWeight: 600, textTransform: 'none' },
        },
        components: {
          MuiCard: {
            defaultProps: {
              elevation: 0,
            },
            styleOverrides: {
              root: ({ theme: t }) => ({
                border: `1px solid ${t.palette.divider}`,
                borderRadius: 16,
                backgroundImage: 'none',
              }),
            },
          },
          MuiPaper: {
            styleOverrides: {
              root: {
                backgroundImage: 'none',
              },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: {
                borderRadius: 10,
                paddingLeft: 16,
                paddingRight: 16,
              },
              containedPrimary: {
                boxShadow: '0 4px 14px 0 rgba(79, 70, 229, 0.25)',
                '&:hover': {
                  boxShadow: '0 6px 20px rgba(79, 70, 229, 0.35)',
                },
              },
            },
          },
          MuiChip: {
            styleOverrides: {
              root: {
                fontWeight: 600,
              },
            },
          },
          MuiDialog: {
            styleOverrides: {
              paper: {
                borderRadius: 18,
              },
            },
          },
        },
      }),
    [mode],
  );

  return (
    <ThemeModeContext.Provider value={{ mode, toggleMode }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </ThemeModeContext.Provider>
  );
};
