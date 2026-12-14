import Axios, { InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '@/lib/config';
import { toaster } from '@/lib/toaster';
import storage from '@/lib/storage';
import { queryClient, queryKeys } from '@/lib/react-query';

function authRequestInterceptor(config: InternalAxiosRequestConfig) {
  const token = storage.getToken();
  if (config && config.headers) {
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers.Accept = 'application/json';
  }
  return config;
}

export const axios = Axios.create({
  baseURL: API_URL,
});

axios.interceptors.request.use(authRequestInterceptor);
axios.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url || '';
    const isAuthAttempt =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthAttempt) {
      storage.clearToken();
      queryClient.setQueryData(queryKeys.auth.user, null);
      if (!window.location.pathname.startsWith('/auth')) {
        window.location.assign('/auth/login');
      }
      return Promise.reject(error);
    }

    const message =
      error?.response?.data?.message || error?.message || 'An unexpected error occurred';
    toaster.error('Request failed', message);

    return Promise.reject(error);
  },
);
