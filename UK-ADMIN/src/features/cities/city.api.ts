import { api } from '../../lib/api-client';

export interface City {
  id: number;
  name: string;
  code: string | null;
  stateId: number;
  status: 'active' | 'inactive';
  state: { id: number; name: string; code: string | null };
  createdAt: string;
  updatedAt: string;
}

export interface CreateCityDto {
  name: string;
  code?: string;
  stateId: number;
  status?: 'active' | 'inactive';
}

export interface UpdateCityDto {
  name?: string;
  code?: string;
  stateId?: number;
  status?: 'active' | 'inactive';
}

export const cityApi = {
  getAll: async (stateId?: number) => {
    const res = await api.get('/cities', { params: stateId ? { stateId } : undefined });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/cities/${id}`);
    return res.data;
  },
  create: async (data: CreateCityDto) => {
    const res = await api.post('/cities', data);
    return res.data;
  },
  update: async (id: number, data: UpdateCityDto) => {
    const res = await api.put(`/cities/${id}`, data);
    return res.data;
  },
  toggleStatus: async (id: number) => {
    const res = await api.patch(`/cities/${id}/toggle-status`);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/cities/${id}`);
    return res.data;
  },
};