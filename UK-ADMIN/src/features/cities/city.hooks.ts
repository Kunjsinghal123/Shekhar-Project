import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { cityApi, CreateCityDto, UpdateCityDto } from './city.api';
import { toast } from 'react-hot-toast';

const KEY = 'cities';

export const useCities = (stateId?: number) =>
  useQuery({
    queryKey: [KEY, stateId],
    queryFn: () => cityApi.getAll(stateId),
  });

export const useCity = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => cityApi.getOne(id),
    enabled: !!id,
  });

export const useCreateCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCityDto) => cityApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'City created');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create city'),
  });
};

export const useUpdateCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCityDto }) => cityApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'City updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update city'),
  });
};

export const useToggleCityStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => cityApi.toggleStatus(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Status updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to toggle status'),
  });
};

export const useDeleteCity = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => cityApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'City deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete city'),
  });
};