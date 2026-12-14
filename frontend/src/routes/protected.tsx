import { Navigate } from 'react-router-dom';
import { AppShell } from '@/components/Layout/AppLayout/Layout';
import { RoleGuard } from '@/components/Guards/RoleGuard';
import { DashboardPage } from '@/features/dashboard';
import { ExpensesPage } from '@/features/expenses';
import { MembersPage } from '@/features/members';

export const protectedRoutes = [
  {
    element: <RoleGuard allowedRoles={['USER', 'ADMIN']} />,
    children: [
      {
        path: '/app',
        element: <AppShell />,
        children: [
          { path: '', element: <DashboardPage /> },
          { path: 'expenses', element: <ExpensesPage /> },
          { path: 'members', element: <MembersPage /> },
          { path: '*', element: <Navigate to="/app" replace /> },
        ],
      },
    ],
  },
];
