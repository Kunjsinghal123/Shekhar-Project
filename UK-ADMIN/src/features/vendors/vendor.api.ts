import { api } from '../../lib/api-client';

export type VendorType = 'BULK' | 'DISTRIBUTOR' | 'REFURBISHER' | 'OTHER';

export interface Vendor {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  type: VendorType;
  vatNo?: string | null; // Renamed from gstNo for UK VAT compliance
  status: 'active' | 'inactive';
  _count?: { purchases: number };
  createdAt: string;
  updatedAt: string;
}

export interface CreateVendorPayload {
  name: string;
  phone: string;
  email?: string;
  address?: string;
  type?: VendorType;
  vatNo?: string; // UK VAT number (e.g. GB 123 4567 89)
  status?: 'active' | 'inactive';
}

export type UpdateVendorPayload = Partial<CreateVendorPayload>;

export const vendorApi = {
  getAll: async (search?: string): Promise<Vendor[]> => {
    const params = search ? { search } : {};
    const res = await api.get('/vendors', { params });
    return res.data?.data ?? res.data ?? [];
  },

  getOne: async (id: number): Promise<Vendor> => {
    const res = await api.get(`/vendors/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (payload: CreateVendorPayload): Promise<Vendor> => {
    const res = await api.post('/vendors', payload);
    return res.data?.data ?? res.data;
  },

  update: async (id: number, payload: UpdateVendorPayload): Promise<Vendor> => {
    const res = await api.patch(`/vendors/${id}`, payload);
    return res.data?.data ?? res.data;
  },

  toggleStatus: async (id: number): Promise<Vendor> => {
    const res = await api.patch(`/vendors/${id}/toggle-status`);
    return res.data?.data ?? res.data;
  },

  getLedger: async (id: number) => {
    const res = await api.get(`/vendors/${id}/ledger`);
    return res.data?.data ?? res.data;
  },

  addPayment: async (id: number, payload: { amount: number; paymentMode?: string; reference?: string; remarks?: string }) => {
    const res = await api.post(`/vendors/${id}/payments`, payload);
    return res.data;
  },

  delete: async (id: number): Promise<void> => {
    await api.delete(`/vendors/${id}`);
  },
};
