import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productApi, CreateProductDto, UpdateProductDto, Product } from './product.api';
import { toast } from 'react-hot-toast';

export const useProducts = (page = 1, limit = 100) =>
  useQuery({
    queryKey: ['products', page, limit],
    queryFn: () => productApi.getAll(page, limit),
  });

export const useActiveProducts = () =>
  useQuery({
    queryKey: ['products', 'active'],
    queryFn: () => productApi.getAllActive(),
  });

export const useProduct = (id: number) =>
  useQuery({
    queryKey: ['product', id],
    queryFn: () => productApi.getOne(id),
    enabled: !!id,
  });

export const useCreateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProductDto) => productApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(res.message || 'Product line created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create product line'),
  });
};

export const useUpdateProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateProductDto }) =>
      productApi.update(id, data),

    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['products'] });
      const previousData = qc.getQueriesData({ queryKey: ['products'] });
      qc.setQueriesData({ queryKey: ['products'] }, (old: any) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((p: Product) =>
            p.id === id ? { ...p, ...data } : p
          ),
        };
      });
      return { previousData };
    },

    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(res.message || 'Product line updated');
    },

    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => {
          qc.setQueryData(queryKey, data);
        });
      }
      toast.error(err.response?.data?.message || 'Failed to update product line');
    },
  });
};

export const useDeleteProduct = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => productApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      toast.success(res.message || 'Product line deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete product line'),
  });
};
