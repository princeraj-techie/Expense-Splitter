import { useRoutes, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { protectedRoutes } from './protected';
import { publicRoutes } from './public';
import { useUser } from '@/lib/auth';
import { NotFound } from '@/components/NotFound';

export const AppRoutes = () => {
  const user = useUser();

  if (user.isLoading) {
    return (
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
    );
  }

  const isAuthenticated = !!user.data;

  const routes = isAuthenticated
    ? [
        ...protectedRoutes,
        ...publicRoutes,
        {
          path: '/',
          element: <Navigate to="/app" replace />,
        },
      ]
    : [
        ...publicRoutes,
        {
          path: '/',
          element: <Navigate to="/auth/login" replace />,
        },
        {
          path: '/app/*',
          element: <Navigate to="/auth/login" replace />,
        },
      ];

  const element = useRoutes([
    ...routes,
    {
      path: '*',
      element: <NotFound />,
    },
  ]);

  return <>{element}</>;
};
