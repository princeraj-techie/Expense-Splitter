import { lazyImport } from '@/lib/lazyImport';
import { PublicGuard } from '@/components/Guards/PublicGuard';

const { AuthRoutes } = lazyImport(() => import('@/features/auth'), 'AuthRoutes');

export const publicRoutes = [
  {
    path: '/auth/*',
    element: <PublicGuard />,
    children: [
      {
        path: '*',
        element: <AuthRoutes />,
      },
    ],
  },
];
