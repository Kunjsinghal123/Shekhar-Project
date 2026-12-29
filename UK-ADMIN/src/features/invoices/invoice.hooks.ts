import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { invoiceApi, CreateInvoiceDto, UpdateInvoiceDto, InvoiceStatus } from './invoice.api';
import { toast } from 'react-hot-toast';

const KEY = 'invoices';

export const useInvoices = (params?: { status?: InvoiceStatus }) =>
  useQuery({
    queryKey: [KEY, params],
    queryFn: () => invoiceApi.getAll(params),
  });

export const useInvoice = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => invoiceApi.getOne(id),
    enabled: !!id,
  });

export const useCreateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvoiceDto) => invoiceApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Invoice created with 20% VAT');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create invoice'),
  });
};

export const useUpdateInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateInvoiceDto }) =>
      invoiceApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Invoice updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update invoice'),
  });
};

export const useDeleteInvoice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => invoiceApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Invoice deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete invoice'),
  });
};
