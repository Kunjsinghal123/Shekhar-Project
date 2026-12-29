import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  customerOrderApi,
  CreateCustomerOrderDto,
  UpdateCustomerOrderDto,
  CustomerOrderStatus,
} from './customerOrder.api';
import { toast } from 'react-hot-toast';

const KEY = 'customer-orders';
const DEMANDS_KEY = 'pending-customer-demands';

export const useCustomerOrders = (params?: {
  customerId?: number;
  status?: CustomerOrderStatus;
  priority?: string;
  search?: string;
}) =>
  useQuery({
    queryKey: [KEY, params],
    queryFn: () => customerOrderApi.getAll(params),
  });

export const usePendingDemands = (customerId?: number) =>
  useQuery({
    queryKey: [DEMANDS_KEY, customerId],
    queryFn: () => customerOrderApi.getPendingDemands(customerId),
  });

export const useCustomerOrder = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => customerOrderApi.getOne(id),
    enabled: !!id,
  });

export const useCreateCustomerOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCustomerOrderDto) => customerOrderApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: [DEMANDS_KEY] });
      toast.success(res.message || 'Customer order created successfully');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create customer order'),
  });
};

export const useUpdateCustomerOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCustomerOrderDto }) =>
      customerOrderApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: [DEMANDS_KEY] });
      toast.success(res.message || 'Customer order updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update customer order'),
  });
};

export const useUpdateCustomerOrderStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: CustomerOrderStatus }) =>
      customerOrderApi.updateStatus(id, status),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: [DEMANDS_KEY] });
      toast.success(res.message || 'Order status updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update status'),
  });
};

export const useDeleteCustomerOrder = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerOrderApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      qc.invalidateQueries({ queryKey: [DEMANDS_KEY] });
      toast.success(res.message || 'Customer order deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete customer order'),
  });
};
