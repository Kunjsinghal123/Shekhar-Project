import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  expenseCategoryApi,
  CreateExpenseCategoryDto,
  UpdateExpenseCategoryDto,
  ExpenseCategory,
} from './expenseCategory.api';
import { toast } from 'react-hot-toast';

const KEY = 'expenseCategories';

export const useExpenseCategories = (page = 1, limit = 100) =>
  useQuery({
    queryKey: [KEY, page, limit],
    queryFn: () => expenseCategoryApi.getAll(page, limit),
  });

export const useActiveExpenseCategories = () =>
  useQuery({
    queryKey: [KEY, 'active'],
    queryFn: () => expenseCategoryApi.getAllActive(),
  });

export const useExpenseCategory = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => expenseCategoryApi.getOne(id),
    enabled: !!id,
  });

export const useCreateExpenseCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExpenseCategoryDto) => expenseCategoryApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Category created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create'),
  });
};

export const useUpdateExpenseCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateExpenseCategoryDto }) =>
      expenseCategoryApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: [KEY] });
      const previousData = qc.getQueriesData({ queryKey: [KEY] });
      qc.setQueriesData({ queryKey: [KEY] }, (old: any) => {
        if (!old?.data) return old;
        return { ...old, data: old.data.map((c: ExpenseCategory) => c.id === id ? { ...c, ...data } : c) };
      });
      return { previousData };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Category updated');
    },
    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => qc.setQueryData(queryKey, data));
      }
      toast.error(err.response?.data?.message || 'Failed to update');
    },
  });
};

export const useDeleteExpenseCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => expenseCategoryApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Category deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete'),
  });
};