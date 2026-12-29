import { api } from '../../lib/api-client';

export interface State {
  id: number;
  name: string;
  code: string | null;
  status: 'active' | 'inactive';
  _count?: { districts: number };
  createdAt: string;
  updatedAt: string;
}

export interface CreateStateDto {
  name: string;
  code?: string;
  status?: 'active' | 'inactive';
}

export interface UpdateStateDto {
  name?: string;
  code?: string;
  status?: 'active' | 'inactive';
}

export const stateApi = {
  getAll: async () => {
    const res = await api.get('/states');
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/states/${id}`);
    return res.data;
  },
  create: async (data: CreateStateDto) => {
    const res = await api.post('/states', data);
    return res.data;
  },
  update: async (id: number, data: UpdateStateDto) => {
    const res = await api.patch(`/states/${id}`, data);
    return res.data;
  },
  toggleStatus: async (id: number) => {
    const res = await api.patch(`/states/${id}/toggle-status`);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/states/${id}`);
    return res.data;
  },
};