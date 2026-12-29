import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  invoiceCommunicationsApi,
  CreateInvoiceCommunicationDto,
  UpdateInvoiceCommunicationDto,
} from './invoiceCommunications.api';
import { toast } from 'react-hot-toast';

const KEY = 'invoiceCommunications';

export const useInvoiceCommunications = (invoiceId?: number) =>
  useQuery({
    queryKey: [KEY, invoiceId],
    queryFn: () => invoiceCommunicationsApi.getAll(invoiceId),
  });

export const useInvoiceCommunication = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => invoiceCommunicationsApi.getOne(id),
    enabled: !!id,
  });

export const useCreateInvoiceCommunication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInvoiceCommunicationDto) =>
      invoiceCommunicationsApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Communication logged');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to log communication'),
  });
};

export const useUpdateInvoiceCommunication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateInvoiceCommunicationDto }) =>
      invoiceCommunicationsApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update'),
  });
};

export const useDeleteInvoiceCommunication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => invoiceCommunicationsApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete'),
  });
};