import toast from 'react-hot-toast';

export const useToast = () => {
  return {
    success: (title: string, message?: string, duration = 3000) =>
      toast.success(
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{title}</div>
          {message && <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>{message}</div>}
        </div>,
        { duration },
      ),
    error: (title: string, message?: string, duration = 4000) =>
      toast.error(
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{title}</div>
          {message && <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>{message}</div>}
        </div>,
        { duration },
      ),
    info: (title: string, message?: string, duration = 3000) =>
      toast(
        <div>
          <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{title}</div>
          {message && <div style={{ fontSize: '0.8rem', opacity: 0.85 }}>{message}</div>}
        </div>,
        { duration },
      ),
    dismiss: toast.dismiss,
  };
};
