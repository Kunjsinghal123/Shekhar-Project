import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attributeOptionApi, CreateAttributeOptionDto, UpdateAttributeOptionDto } from './attributeOption.api';
import { toast } from 'react-hot-toast';

const KEY = 'attributeOptions';

export const useAttributeOptions = (attributeId?: number) =>
  useQuery({
    queryKey: [KEY, attributeId],
    queryFn: () => attributeOptionApi.getAll(attributeId),
  });

export const useAttributeOption = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => attributeOptionApi.getOne(id),
    enabled: !!id,
  });

export const useCreateAttributeOption = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAttributeOptionDto) => attributeOptionApi.create(data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attribute option created'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create'),
  });
};

export const useUpdateAttributeOption = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAttributeOptionDto }) => attributeOptionApi.update(id, data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attribute option updated'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update'),
  });
};

export const useDeleteAttributeOption = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => attributeOptionApi.delete(id),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attribute option deleted'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete'),
  });
};