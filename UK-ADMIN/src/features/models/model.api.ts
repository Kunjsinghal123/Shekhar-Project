import { api } from '../../lib/api-client';

export interface Model {
  id: number;
  name: string;
  slug: string;
  brandId: number;
  categoryId?: number | null;
  launchYear?: number | null;
  status: 'active' | 'discontinued';
  brand?: { id: number; name: string };
  category?: { id: number; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateModelDto {
  brandId: number;
  categoryId?: number;
  name: string;
  launchYear?: number;
  status?: 'active' | 'discontinued';
}

export interface UpdateModelDto {
  brandId?: number;
  categoryId?: number;
  name?: string;
  launchYear?: number;
  status?: 'active' | 'discontinued';
}

export const modelApi = {
  getAll: async (page = 1, limit = 100, brandId?: number) => {
    const res = await api.get('/models', {
      params: { page, limit, showAll: 'true', ...(brandId ? { brandId } : {}) },
    });
    return res.data;
  },

  getAllActive: async (brandId?: number) => {
    const res = await api.get('/models', {
      params: { showAll: 'false', ...(brandId ? { brandId } : {}) },
    });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/models/${id}`);
    return res.data;
  },

  create: async (data: CreateModelDto) => {
    const res = await api.post('/models', data);
    return res.data;
  },

  update: async (id: number, data: UpdateModelDto) => {
    const res = await api.patch(`/models/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/models/${id}`);
    return res.data;
  },
};