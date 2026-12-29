import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerApi, CreateCustomerPayload, UpdateCustomerPayload } from './customer.api';
import { toast } from 'react-hot-toast';

const KEY = ['customers'];

export const useCustomers = (search?: string) =>
  useQuery({
    queryKey: [...KEY, search],
    queryFn: () => customerApi.getAll(search),
  });

export const useCustomer = (id: number) =>
  useQuery({
    queryKey: [...KEY, id],
    queryFn: () => customerApi.getOne(id),
    enabled: !!id,
  });

export const useCreateCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateCustomerPayload) => customerApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Customer added successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to add customer'),
  });
};

export const useUpdateCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateCustomerPayload }) =>
      customerApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Customer updated successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to update customer'),
  });
};

export const useToggleCustomerStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerApi.toggleStatus(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to toggle status'),
  });
};

export const useCustomerLedger = (id: number) =>
  useQuery({
    queryKey: [...KEY, 'ledger', id],
    queryFn: () => customerApi.getLedger(id),
    enabled: !!id,
  });

export const useAddCustomerPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { amount: number; paymentMode?: string; reference?: string; remarks?: string } }) =>
      customerApi.addPayment(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: [...KEY, 'ledger', id] });
      toast.success('Payment collected successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to record payment'),
  });
};

export const useDeleteCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Customer deleted');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to delete customer'),
  });
};