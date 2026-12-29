import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { modelApi, CreateModelDto, UpdateModelDto, Model } from './model.api';
import { toast } from 'react-hot-toast';

export const useModels = (page = 1, limit = 100, brandId?: number) =>
  useQuery({
    queryKey: ['models', page, limit, brandId],
    queryFn: () => modelApi.getAll(page, limit, brandId),
  });

export const useActiveModels = (brandId?: number) =>
  useQuery({
    queryKey: ['models', 'active', brandId],
    queryFn: () => modelApi.getAllActive(brandId),
  });

export const useModel = (id: number) =>
  useQuery({
    queryKey: ['model', id],
    queryFn: () => modelApi.getOne(id),
    enabled: !!id,
  });

export const useCreateModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateModelDto) => modelApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['models'] });
      toast.success(res.message || 'Model created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create model'),
  });
};

export const useUpdateModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateModelDto }) =>
      modelApi.update(id, data),

    onMutate: async ({ id, data }) => {
      await qc.cancelQueries({ queryKey: ['models'] });
      const previousData = qc.getQueriesData({ queryKey: ['models'] });
      qc.setQueriesData({ queryKey: ['models'] }, (old: any) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: old.data.map((m: Model) =>
            m.id === id ? { ...m, ...data } : m
          ),
        };
      });
      return { previousData };
    },

    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['models'] });
      toast.success(res.message || 'Model updated');
    },

    onError: (err: any, _vars, context) => {
      if (context?.previousData) {
        context.previousData.forEach(([queryKey, data]: [any, any]) => {
          qc.setQueryData(queryKey, data);
        });
      }
      toast.error(err.response?.data?.message || 'Failed to update model');
    },
  });
};

export const useDeleteModel = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => modelApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['models'] });
      toast.success(res.message || 'Model deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete model'),
  });
};