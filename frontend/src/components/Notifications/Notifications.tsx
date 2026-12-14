import { Toaster } from 'react-hot-toast';

export const Notifications = () => {
  return (
    <Toaster containerClassName='toast-wrap'
      position="top-right"
      toastOptions={{
        duration: 3000,
        success: {
          iconTheme: {
            primary: '#10b981',
            secondary: '#fff',
          },
        },
        error: {
          iconTheme: {
            primary: '#ef4444',
            secondary: '#fff',
          },
        },
        loading: {
          iconTheme: {
            primary: '#3b82f6',
            secondary: '#fff',
          },
        },
      }}
    />
  );
};