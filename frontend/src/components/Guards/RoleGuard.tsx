import { Navigate, Outlet } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { useUser } from '@/lib/auth';
import { AuthUser } from '@/features/auth';

type RoleGuardProps = {
  allowedRoles: Array<AuthUser['role']>;
  redirectTo?: string;
};

export const RoleGuard = ({ allowedRoles, redirectTo = '/app' }: RoleGuardProps) => {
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

  if (!user.data) {
    return <Navigate to="/auth/login" replace />;
  }

  if (!allowedRoles.includes(user.data.role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
};
