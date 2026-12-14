import * as React from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter as Router } from 'react-router-dom';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { Notifications } from '@/components/Notifications/Notifications';
import { queryClient } from '@/lib/react-query';
import { AppThemeProvider } from '@/lib/theme';

const ErrorFallback = () => {
  return (
    <Box
      role="alert"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 2,
        p: 3,
      }}
    >
      <Typography variant="h5" color="error.main">
        Something went wrong
      </Typography>
      <Typography variant="body2" color="text.secondary">
        An unexpected error occurred. Try reloading the application.
      </Typography>
      <Button
        variant="contained"
        onClick={() => window.location.assign(window.location.origin)}
      >
        Reload App
      </Button>
    </Box>
  );
};

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    <React.Suspense
      fallback={
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <CircularProgress />
        </Box>
      }
    >
      <ErrorBoundary FallbackComponent={ErrorFallback}>
        <HelmetProvider>
          <QueryClientProvider client={queryClient}>
            <AppThemeProvider>
              <Notifications />
              <Router>{children}</Router>
            </AppThemeProvider>
          </QueryClientProvider>
        </HelmetProvider>
      </ErrorBoundary>
    </React.Suspense>
  );
};
