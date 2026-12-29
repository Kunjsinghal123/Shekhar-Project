import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attributeApi, CreateAttributeDto, UpdateAttributeDto } from './attribute.api';
import { toast } from 'react-hot-toast';

export const useAttributes = () =>
  useQuery({ queryKey: ['attributes'], queryFn: () => attributeApi.getAll() });

export const useAttribute = (id: number) =>
  useQuery({ queryKey: ['attribute', id], queryFn: () => attributeApi.getOne(id), enabled: !!id });

export const useCreateAttribute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAttributeDto) => attributeApi.create(data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: ['attributes'] }); toast.success(res.message || 'Attribute created'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create attribute'),
  });
};

export const useUpdateAttribute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAttributeDto }) => attributeApi.update(id, data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: ['attributes'] }); toast.success(res.message || 'Attribute updated'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update attribute'),
  });
};

export const useDeleteAttribute = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => attributeApi.delete(id),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: ['attributes'] }); toast.success(res.message || 'Attribute deleted'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete attribute'),
  });
};