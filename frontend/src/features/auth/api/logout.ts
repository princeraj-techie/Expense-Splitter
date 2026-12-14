import { axios } from '@/lib/axios';

export const logout = (): Promise<{ message: string }> => {
  return axios.post('/auth/logout');
};
