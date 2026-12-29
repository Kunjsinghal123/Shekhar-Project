import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { brandApi, CreateBrandDto, UpdateBrandDto, Brand } from './brand.api';
import { toast } from 'react-hot-toast';

export const useBrands = (page = 1, limit = 100) =>
  useQuery({
    queryKey: ['brands', page, limit],
    queryFn: () => brandApi.getAll(page, limit),
  });

export const useActiveBrands = () =>
  useQuery({
    queryKey: ['brands', 'active'],
    queryFn: () => brandApi.getAllActive(),
  });

export const useBrand = (id: number) =>
  useQuery({
    queryKey: ['brand', id],
    queryFn: () => brandApi.getOne(id),
    enabled: !!id,
  });

export const useCreateBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBrandDto) => brandApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success(res.message || 'Brand created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create brand'),
  });
};

export const useUpdateBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateBrandDto }) =>
      brandApi.update(id, data),
    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['brands'] });
      const previousData = qc.getQueriesData({ queryKey: ['brands'] });
      qc.setQueriesData({ queryKey: ['brands'] }, (old: any) => {
        if (!old?.data) return old;
        return { ...old, data: old.data.map((b: Brand) => b.id === id ? { ...b, ...data } : b) };
      });
      return { previousData };
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success(res.message || 'Brand updated');
    },
    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => {
          qc.setQueryData(queryKey, data);
        });
      }
      toast.error(err.response?.data?.message || 'Failed to update brand');
    },
  });
};

export const useDeleteBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => brandApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['brands'] });
      toast.success(res.message || 'Brand deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete brand'),
  });
};