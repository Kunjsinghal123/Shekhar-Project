import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { profitLossApi, CreateProfitLossDto, UpdateProfitLossDto } from './profitLoss.api';
import { toast } from 'react-hot-toast';

const KEY = 'profitLoss';

export const useProfitLoss = (fromDate?: string, toDate?: string) =>
  useQuery({
    queryKey: [KEY, fromDate, toDate],
    queryFn: () => profitLossApi.getAll(fromDate, toDate),
  });

export const useProfitLossItem = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => profitLossApi.getOne(id),
    enabled: !!id,
  });

export const useCreateProfitLoss = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateProfitLossDto) => profitLossApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'P&L report created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create report'),
  });
};

export const useUpdateProfitLoss = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateProfitLossDto }) =>
      profitLossApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'P&L report updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update report'),
  });
};

export const useDeleteProfitLoss = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => profitLossApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'P&L report deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete report'),
  });
};