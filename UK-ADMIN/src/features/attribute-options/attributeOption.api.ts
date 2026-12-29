import { api } from '../../lib/api-client';

export interface AttributeOption {
  id: number;
  attributeId: number;
  value: string;
  label: string;
  sortOrder: number;
  attribute?: { id: number; code: string; label: string };
  createdAt: string;
}

export interface CreateAttributeOptionDto {
  attributeId: number;
  value: string;
  label: string;
  sortOrder?: number;
}

export interface UpdateAttributeOptionDto {
  attributeId?: number;
  value?: string;
  label?: string;
  sortOrder?: number;
}

export const attributeOptionApi = {
  getAll: async (attributeId?: number) => {
    const res = await api.get('/attribute-options', {
      params: attributeId ? { attributeId } : undefined,
    });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/attribute-options/${id}`);
    return res.data;
  },
  create: async (data: CreateAttributeOptionDto) => {
    const res = await api.post('/attribute-options', data);
    return res.data;
  },
  update: async (id: number, data: UpdateAttributeOptionDto) => {
    const res = await api.patch(`/attribute-options/${id}`, data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/attribute-options/${id}`);
    return res.data;
  },
};