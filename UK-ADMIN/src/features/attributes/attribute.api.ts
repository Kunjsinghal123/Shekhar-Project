import { api } from '../../lib/api-client';

export type AttributeDataType = 'TEXT' | 'NUMBER' | 'DECIMAL' | 'BOOLEAN' | 'SELECT' | 'MULTISELECT' | 'DATE';
export type AttributeScope = 'PRODUCT' | 'VARIANT' | 'ITEM';

export interface Attribute {
  id: number;
  code: string;
  label: string;
  dataType: AttributeDataType;
  scope: AttributeScope;
  isVariant: boolean;
  status: 'active' | 'inactive';
  options?: { id: number; value: string; label: string; sortOrder: number }[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateAttributeDto {
  code: string;
  label: string;
  dataType: AttributeDataType;
  scope: AttributeScope;
  isVariant?: boolean;
  status?: 'active' | 'inactive';
}

export interface UpdateAttributeDto {
  code?: string;
  label?: string;
  dataType?: AttributeDataType;
  scope?: AttributeScope;
  isVariant?: boolean;
  status?: 'active' | 'inactive';
}

export const attributeApi = {
  getAll: async () => { const res = await api.get('/attributes'); return res.data; },
  getOne: async (id: number) => { const res = await api.get(`/attributes/${id}`); return res.data; },
  create: async (data: CreateAttributeDto) => { const res = await api.post('/attributes', data); return res.data; },
  update: async (id: number, data: UpdateAttributeDto) => { const res = await api.patch(`/attributes/${id}`, data); return res.data; },
  delete: async (id: number) => { const res = await api.delete(`/attributes/${id}`); return res.data; },
};