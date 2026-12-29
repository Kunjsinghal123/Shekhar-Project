import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { itemApi, CreateItemDto, UpdateItemDto, ItemStatus } from './item.api';
import { toast } from 'react-hot-toast';

const KEY = 'items';

export const useItems = (params?: { variantId?: number; status?: ItemStatus }) =>
  useQuery({ queryKey: [KEY, params], queryFn: () => itemApi.getAll(params) });

export const useItem = (id: number) =>
  useQuery({ queryKey: [KEY, id], queryFn: () => itemApi.getOne(id), enabled: !!id });

export const useCreateItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateItemDto) => itemApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create item'),
  });
};

export const useUpdateItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateItemDto }) => itemApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      toast.success('Item updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update item'),
  });
};

export const useDeleteItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => itemApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete item'),
  });
};