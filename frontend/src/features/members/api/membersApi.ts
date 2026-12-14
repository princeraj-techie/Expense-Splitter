import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/lib/axios';
import { invalidateFinanceQueries, queryKeys } from '@/lib/react-query';
import { toaster } from '@/lib/toaster';
import { CreateMemberDTO, Member, UpdateMemberDTO } from '../types';

export const fetchMembers = (): Promise<{ members: Member[]; total: number }> => {
  return axios.get('/members');
};

export const createMemberRequest = (
  payload: CreateMemberDTO,
): Promise<{ member: Member; message: string }> => {
  return axios.post('/members', payload);
};

export const updateMemberRequest = ({
  memberId,
  data,
}: {
  memberId: string;
  data: UpdateMemberDTO;
}): Promise<{ member: Member; message: string }> => {
  return axios.patch(`/members/${memberId}`, data);
};

export const deleteMemberRequest = (memberId: string): Promise<{ message: string }> => {
  return axios.delete(`/members/${memberId}`);
};

export function useMembers() {
  return useQuery({
    queryKey: queryKeys.members.all,
    queryFn: fetchMembers,
  });
}

export function useCreateMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createMemberRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Member added', res.message);
    },
  });
}

export function useUpdateMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateMemberRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Member updated', res.message);
    },
  });
}

export function useDeleteMember() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteMemberRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Member removed', res.message);
    },
  });
}
