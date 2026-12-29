import { api } from '../../lib/api-client';

export interface Brand {
  id: number;
  name: string;
  slug: string;
  logoUrl?: string | null;
  bannerUrl?: string | null;
  description?: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
  updatedAt: string;
}

export interface CreateBrandDto {
  name: string;
  status?: 'active' | 'inactive';
}

export interface UpdateBrandDto {
  name?: string;
  status?: 'active' | 'inactive';
}

export const brandApi = {
  getAll: async (page = 1, limit = 100) => {
    const res = await api.get('/brands', { params: { page, limit, showAll: 'true' } });
    return res.data;
  },
  getAllActive: async () => {
    const res = await api.get('/brands', { params: { showAll: 'false' } });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/brands/${id}`);
    return res.data;
  },
  create: async (data: CreateBrandDto) => {
    const res = await api.post('/brands', data);
    return res.data;
  },
  update: async (id: number, data: UpdateBrandDto) => {
    const res = await api.patch(`/brands/${id}`, data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/brands/${id}`);
    return res.data;
  },
};