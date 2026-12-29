import { api } from '../../lib/api-client';

export interface Product {
  id: number;
  name: string;
  slug: string;
  categoryId?: number | null;
  modelId?: number | null;
  description?: string | null;
  vatRate: number; // e.g. 20.00
  status: 'active' | 'inactive';
  category?: { id: number; name: string } | null;
  model?:    { id: number; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductDto {
  name: string;
  categoryId?: number;
  modelId?: number;
  vatRate?: number; // UK standard rate 20%
  description?: string;
  status?: 'active' | 'inactive';
}

export interface UpdateProductDto {
  name?: string;
  categoryId?: number;
  modelId?: number;
  vatRate?: number;
  description?: string;
  status?: 'active' | 'inactive';
}

export const productApi = {
  getAll: async (page = 1, limit = 100) => {
    const res = await api.get('/products', {
      params: { page, limit, showAll: 'true' },
    });
    return res.data;
  },

  getAllActive: async () => {
    const res = await api.get('/products', { params: { showAll: 'false' } });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/products/${id}`);
    return res.data;
  },

  create: async (data: CreateProductDto) => {
    const res = await api.post('/products', data);
    return res.data;
  },

  update: async (id: number, data: UpdateProductDto) => {
    const res = await api.patch(`/products/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/products/${id}`);
    return res.data;
  },
};
