import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { dailySalesApi, AggregateDto } from './dailySales.api';
import { api } from '../../lib/api-client';
import { toast } from 'react-hot-toast';

const KEY = 'dailySales';

export const useDailySales = (
  fromDate?: string,
  toDate?: string,
  enabled: boolean = true,
) =>
  useQuery({
    queryKey: [KEY, fromDate, toDate],
    queryFn: () => dailySalesApi.getAll(fromDate, toDate),
    enabled,
  });

export const useDailySalesItem = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => dailySalesApi.getOne(id),
    enabled: !!id,
  });

// Backend only supports aggregate (upsert) — no manual create/update/delete
export const useAggregateDailySales = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: AggregateDto) => dailySalesApi.aggregate(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Daily sales aggregated successfully');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to aggregate daily sales'),
  });
};