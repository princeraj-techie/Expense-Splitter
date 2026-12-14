import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axios } from '@/lib/axios';
import { invalidateFinanceQueries, queryKeys } from '@/lib/react-query';
import { toaster } from '@/lib/toaster';
import {
  Expense,
  ExpenseListQuery,
  ExpenseListResponse,
  ExpensePayloadDTO,
} from '../types';

export const fetchExpenses = (params: ExpenseListQuery): Promise<ExpenseListResponse> => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== ''),
  );
  return axios.get('/expenses', { params: cleanParams });
};

export const createExpenseRequest = (
  payload: ExpensePayloadDTO,
): Promise<{ expense: Expense; message: string }> => {
  return axios.post('/expenses', payload);
};

export const updateExpenseRequest = ({
  expenseId,
  data,
}: {
  expenseId: string;
  data: ExpensePayloadDTO;
}): Promise<{ expense: Expense; message: string }> => {
  return axios.put(`/expenses/${expenseId}`, data);
};

export const deleteExpenseRequest = (expenseId: string): Promise<{ message: string }> => {
  return axios.delete(`/expenses/${expenseId}`);
};

export function useExpenses(query: ExpenseListQuery) {
  return useQuery({
    queryKey: queryKeys.expenses.list(query as Record<string, unknown>),
    queryFn: () => fetchExpenses(query),
    placeholderData: keepPreviousData,
  });
}

export function useCreateExpense() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: createExpenseRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Expense recorded', res.message);
    },
  });
}

export function useUpdateExpense() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: updateExpenseRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Expense updated', res.message);
    },
  });
}

export function useDeleteExpense() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: deleteExpenseRequest,
    onSuccess: async (res) => {
      await invalidateFinanceQueries(client);
      toaster.success('Expense deleted', res.message);
    },
  });
}
