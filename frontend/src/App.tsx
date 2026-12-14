import { AppProvider } from '@/providers/app';
import { AppRoutes } from '@/routes';
import { useToast } from './hooks/useToast';

export const toaster = useToast();

function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}

export default App;
