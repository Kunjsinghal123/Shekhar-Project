import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stateApi, CreateStateDto, UpdateStateDto } from './state.api';
import { toast } from 'react-hot-toast';

const KEY = 'states';

export const useStates = () =>
  useQuery({
    queryKey: [KEY],
    queryFn: () => stateApi.getAll(),
  });

export const useState = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => stateApi.getOne(id),
    enabled: !!id,
  });

export const useCreateState = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateStateDto) => stateApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'State created');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to create state'),
  });
};

export const useUpdateState = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateStateDto }) => stateApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'State updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to update state'),
  });
};

export const useToggleStateStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => stateApi.toggleStatus(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Status updated');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to toggle status'),
  });
};

export const useDeleteState = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => stateApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'State deleted');
    },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed to delete state'),
  });
};