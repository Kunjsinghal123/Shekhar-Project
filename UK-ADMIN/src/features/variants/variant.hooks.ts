import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { variantApi, CreateVariantDto, UpdateVariantDto, Variant } from './variant.api';
import { toast } from 'react-hot-toast';

export const useVariants = (page = 1, limit = 100, productId?: number) =>
  useQuery({
    queryKey: ['variants', page, limit, productId],
    queryFn: () => variantApi.getAll(page, limit, productId),
  });

export const useActiveVariants = (productId?: number) =>
  useQuery({
    queryKey: ['variants', 'active', productId],
    queryFn: () => variantApi.getAllActive(productId),
  });

export const useVariant = (id: number) =>
  useQuery({
    queryKey: ['variant', id],
    queryFn: () => variantApi.getOne(id),
    enabled: !!id,
  });

export const useCreateVariant = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateVariantDto) => variantApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['variants'] });
      toast.success(res.message || 'Variant created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create variant'),
  });
};

export const useUpdateVariant = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateVariantDto }) =>
      variantApi.update(id, data),

    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['variants'] });
      const previousData = qc.getQueriesData({ queryKey: ['variants'] });
      qc.setQueriesData({ queryKey: ['variants'] }, (old: any) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((v: Variant) =>
            v.id === id ? { ...v, ...data } : v
          ),
        };
      });
      return { previousData };
    },

    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['variants'] });
      toast.success(res.message || 'Variant updated');
    },

    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => {
          qc.setQueryData(queryKey, data);
        });
      }
      toast.error(err.response?.data?.message || 'Failed to update variant');
    },
  });
};

export const useDeleteVariant = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => variantApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['variants'] });
      toast.success(res.message || 'Variant deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete variant'),
  });
};