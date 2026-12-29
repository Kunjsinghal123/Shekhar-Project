import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { expenseApi, CreateExpenseDto, UpdateExpenseDto } from './expense.api';
import { toast } from 'react-hot-toast';

const KEY = 'expenses';

export const useExpenses = (categoryId?: number, from?: string, to?: string) =>
  useQuery({
    queryKey: [KEY, categoryId, from, to],
    queryFn: () => expenseApi.getAll(categoryId, from, to),
  });

export const useExpense = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => expenseApi.getOne(id),
    enabled: !!id,
  });

export const useCreateExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExpenseDto) => expenseApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Expense recorded');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create expense'),
  });
};

export const useUpdateExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateExpenseDto }) =>
      expenseApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Expense updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update'),
  });
};

export const useDeleteExpense = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => expenseApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Expense deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete'),
  });
};