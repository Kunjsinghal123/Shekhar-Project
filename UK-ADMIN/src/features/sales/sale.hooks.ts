import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { saleApi, CreateSaleDto, UpdateSaleDto, SaleStatus, InvoiceStatus } from './sale.api';
import { toast } from 'react-hot-toast';

const KEY = 'sales';

export const useSales = (params?: {
  customerId?: number;
  status?: SaleStatus;
  invoiceStatus?: InvoiceStatus;
  fromDate?: string;
  toDate?: string;
  variantId?: number;
  limit?: number;
}) =>
  useQuery({
    queryKey: [KEY, params],
    queryFn: () => saleApi.getAll(params),
  });

export const useSale = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => saleApi.getOne(id),
    enabled: !!id,
  });

export const useSalesSummary = (fromDate?: string, toDate?: string) =>
  useQuery({
    queryKey: [KEY, 'summary', fromDate, toDate],
    queryFn: () => saleApi.summary(fromDate, toDate),
  });

export const useCreateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSaleDto) => saleApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['balanceSheet'] });
      toast.success(res.message || 'Sale recorded with VAT 20%');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create sale'),
  });
};

export const useUpdateSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSaleDto }) =>
      saleApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['balanceSheet'] });
      toast.success(res.message || 'Sale updated with recalculated VAT');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update sale'),
  });
};

export const useDeleteSale = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => saleApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: ['items'] });
      qc.invalidateQueries({ queryKey: ['stockSummary'] });
      qc.invalidateQueries({ queryKey: ['invoices'] });
      qc.invalidateQueries({ queryKey: ['balanceSheet'] });
      toast.success(res.message || 'Sale deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete sale'),
  });
};
