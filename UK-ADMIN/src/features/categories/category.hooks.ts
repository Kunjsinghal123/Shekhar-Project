import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { categoryApi, CreateCategoryDto, UpdateCategoryDto, Category } from './category.api';
import { toast } from 'react-hot-toast';

export const useCategories = (page = 1, limit = 100) =>
  useQuery({
    queryKey: ['categories', page, limit],
    queryFn: () => categoryApi.getAll(page, limit),
  });

export const useActiveCategories = () =>
  useQuery({
    queryKey: ['categories', 'active'],
    queryFn: () => categoryApi.getAllActive(),
  });

export const useCategory = (id: number) =>
  useQuery({
    queryKey: ['category', id],
    queryFn: () => categoryApi.getOne(id),
    enabled: !!id,
  });

export const useCreateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ data }: { data: CreateCategoryDto }) => categoryApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success(res.message || 'Category created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create category'),
  });
};

export const useUpdateCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCategoryDto }) =>
      categoryApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['categories'] });
      const previousData = qc.getQueriesData({ queryKey: ['categories'] });
      qc.setQueriesData({ queryKey: ['categories'] }, (old: any) => {
        if (!old?.data) return old;
        return { ...old, data: old.data.map((c: Category) => c.id === id ? { ...c, ...data } : c) };
      });
      return { previousData };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success(res.message || 'Category updated');
    },
    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => {
          qc.setQueryData(queryKey, data);
        });
      }
      toast.error(err.response?.data?.message || 'Failed to update category');
    },
  });
};

export const useDeleteCategory = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => categoryApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      toast.success(res.message || 'Category deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete category'),
  });
};