import { api } from '../../lib/api-client';

export interface CustomerNote {
  id: number;
  customerId: number;
  note: string;
  createdBy: number | null;
  createdAt: string;
  customer?: { id: number; name: string };
}

export interface CreateCustomerNoteDto {
  customerId: number;
  note: string;
}

export const customerNotesApi = {
  getAll: async (customerId?: number) => {
    const res = await api.get('/customer-notes', {
      params: customerId ? { customerId } : undefined,
    });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/customer-notes/${id}`);
    return res.data;
  },
  create: async (data: CreateCustomerNoteDto) => {
    const res = await api.post('/customer-notes', data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/customer-notes/${id}`);
    return res.data;
  },
};