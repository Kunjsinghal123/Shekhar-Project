import { api } from '../../lib/api-client';

export interface Category {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  status: 'active' | 'inactive';
  parent?: { id: number; name: string } | null;
  children?: Category[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCategoryDto {
  name: string;
  parentId?: number;
  status?: 'active' | 'inactive';
}

export interface UpdateCategoryDto {
  name?: string;
  parentId?: number;
  status?: 'active' | 'inactive';
}

export const categoryApi = {
  getAll: async (page = 1, limit = 100) => {
    const res = await api.get('/categories', { params: { page, limit, showAll: 'true' } });
    return res.data;
  },
  getAllActive: async () => {
    const res = await api.get('/categories', { params: { showAll: 'false' } });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/categories/${id}`);
    return res.data;
  },
  create: async (data: CreateCategoryDto) => {
    const res = await api.post('/categories', data);
    return res.data;
  },
  update: async (id: number, data: UpdateCategoryDto) => {
    const res = await api.patch(`/categories/${id}`, data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/categories/${id}`);
    return res.data;
  },
};