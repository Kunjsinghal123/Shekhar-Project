import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purchaseApi, CreatePurchaseDto, UpdatePurchaseDto, PurchaseStatus } from './purchase.api';
import { toast } from 'react-hot-toast';

const KEY = 'purchases';

export const usePurchases = (params?: {
  vendorId?: number;
  status?: PurchaseStatus;
  variantId?: number;
  limit?: number;
  fromDate?: string;
  toDate?: string;
}) =>
  useQuery({
    queryKey: [KEY, params],
    queryFn: () => purchaseApi.getAll(params),
  });

export const usePurchase = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => purchaseApi.getOne(id),
    enabled: !!id,
  });

export const useCreatePurchase = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePurchaseDto) => purchaseApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast.success(res.message || 'Purchase created with VAT 20%');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create purchase'),
  });
};

export const useUpdatePurchase = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePurchaseDto }) =>
      purchaseApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast.success(res.message || 'Purchase updated with VAT');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update purchase'),
  });
};

export const useDeletePurchase = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => purchaseApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['sales'] });
      qc.invalidateQueries({ queryKey: ['vendors'] });
      toast.success(res.message || 'Purchase deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete purchase'),
  });
};
