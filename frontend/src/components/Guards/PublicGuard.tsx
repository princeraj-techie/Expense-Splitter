import { Navigate, Outlet } from 'react-router-dom';
import { useUser } from '@/lib/auth';

export const PublicGuard = () => {
  const user = useUser();

  if (user.data) {
    return <Navigate to="/app" replace />;
  }

  return <Outlet />;
};
