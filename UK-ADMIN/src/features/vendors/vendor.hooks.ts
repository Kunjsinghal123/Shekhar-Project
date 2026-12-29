import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vendorApi, CreateVendorPayload, UpdateVendorPayload } from './vendor.api';
import { toast } from 'react-hot-toast';

const KEY = ['vendors'];

export const useVendors = (search?: string) =>
  useQuery({
    queryKey: [...KEY, search],
    queryFn: () => vendorApi.getAll(search),
  });

export const useVendor = (id: number) =>
  useQuery({
    queryKey: [...KEY, id],
    queryFn: () => vendorApi.getOne(id),
    enabled: !!id,
  });

export const useCreateVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateVendorPayload) => vendorApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Vendor registered successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to create vendor'),
  });
};

export const useUpdateVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: UpdateVendorPayload }) =>
      vendorApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Vendor updated successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to update vendor'),
  });
};

export const useToggleVendorStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => vendorApi.toggleStatus(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to toggle status'),
  });
};

export const useVendorLedger = (id: number) =>
  useQuery({
    queryKey: [...KEY, 'ledger', id],
    queryFn: () => vendorApi.getLedger(id),
    enabled: !!id,
  });

export const useAddVendorPayment = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: { amount: number; paymentMode?: string; reference?: string; remarks?: string } }) =>
      vendorApi.addPayment(id, payload),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: KEY });
      qc.invalidateQueries({ queryKey: [...KEY, 'ledger', id] });
      toast.success('Vendor payment recorded successfully');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to record vendor payment'),
  });
};

export const useDeleteVendor = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => vendorApi.delete(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: KEY });
      toast.success('Vendor deleted');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message ?? 'Failed to delete vendor'),
  });
};
