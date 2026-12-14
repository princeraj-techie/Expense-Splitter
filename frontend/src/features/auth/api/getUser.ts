import { axios } from '@/lib/axios';
import { AuthUser } from '../types';

export const getUser = (): Promise<{ user: AuthUser }> => {
  return axios.get('/auth/me');
};
