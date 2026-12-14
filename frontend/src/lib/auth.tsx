import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getUser,
  loginWithEmailAndPassword,
  logout,
  registerWithEmailAndPassword,
  AuthUser,
  LoginCredentialsDTO,
  RegisterCredentialsDTO,
  UserResponse,
} from '@/features/auth';
import storage from '@/lib/storage';
import { queryKeys } from '@/lib/react-query';

function persistAuthToken(data: UserResponse): AuthUser {
  if (data.tokens?.access?.token) {
    storage.setToken(data.tokens.access.token);
  }
  return data.user;
}

async function fetchCurrentUser(): Promise<AuthUser | null> {
  const token = storage.getToken();
  if (!token) return null;

  try {
    const response = await getUser();
    return response?.user ?? null;
  } catch {
    storage.clearToken();
    return null;
  }
}

export function useUser() {
  return useQuery({
    queryKey: queryKeys.auth.user,
    queryFn: fetchCurrentUser,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useLogin() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: LoginCredentialsDTO) => {
      const response = await loginWithEmailAndPassword(credentials);
      return persistAuthToken(response);
    },
    onSuccess: (user) => {
      client.setQueryData(queryKeys.auth.user, user);
    },
  });
}

export function useRegister() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async (credentials: RegisterCredentialsDTO) => {
      const response = await registerWithEmailAndPassword(credentials);
      return persistAuthToken(response);
    },
    onSuccess: (user) => {
      client.setQueryData(queryKeys.auth.user, user);
    },
  });
}

export function useLogout() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      try {
        await logout();
      } catch {
        // Ignore server errors during logout so local session always clears
      } finally {
        storage.clearToken();
      }
    },
    onSuccess: () => {
      client.clear();
      client.setQueryData(queryKeys.auth.user, null);
    },
  });
}
