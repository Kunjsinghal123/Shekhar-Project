import { api } from '../../lib/api-client';

export interface Customer {
  id: number;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
  _count?: { sales: number };
}

export interface CreateCustomerPayload {
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  status?: 'active' | 'inactive';
}

export type UpdateCustomerPayload = Partial<CreateCustomerPayload>;

export const customerApi = {
  getAll: async (search?: string): Promise<Customer[]> => {
    const params = search ? { search } : {};
    const res = await api.get('/customers', { params });
    return res.data?.data ?? res.data ?? [];
  },

  getOne: async (id: number): Promise<Customer> => {
    const res = await api.get(`/customers/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (payload: CreateCustomerPayload): Promise<Customer> => {
    const res = await api.post('/customers', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: number, payload: UpdateCustomerPayload): Promise<Customer> => {
    const res = await api.patch(`/customers/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  toggleStatus: async (id: number): Promise<Customer> => {
    const res = await api.patch(`/customers/${id}/toggle-status`);
    return res.data?.data ?? res.data;
  },

  getLedger: async (id: number) => {
    const res = await api.get(`/customers/${id}/ledger`);
    return res.data?.data ?? res.data;
  },

  addPayment: async (id: number, payload: { amount: number; paymentMode?: string; reference?: string; remarks?: string }) => {
    const res = await api.post(`/customers/${id}/payments`, payload);
    return res.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/customers/${id}`);
  },
};