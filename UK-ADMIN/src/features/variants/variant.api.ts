import { api } from '../../lib/api-client';

export interface Variant {
  id:           number;
  productId:    number;
  name:         string;
  sku?:         string;
  costPrice?:   number;
  sellingPrice?: number;
  mrp?:         number | null;
  status:       'active' | 'inactive';
  product?:     { id: number; name: string };
  createdAt:    string;
  updatedAt:    string;
}

export interface CreateVariantDto {
  productId:     number;
  name:          string;
  sku?:          string;
  costPrice?:    number;
  sellingPrice?: number;
  mrp?:          number;
  status?:       'active' | 'inactive';
}

export interface UpdateVariantDto {
  productId?:    number;
  name?:         string;
  sku?:          string;
  costPrice?:    number;
  sellingPrice?: number;
  mrp?:          number;
  status?:       'active' | 'inactive';
}

function normalizeVariant(v: any): Variant {
  return {
    ...v,
    mrp:          v.compareAt    != null ? Number(v.compareAt)    : null,
    costPrice:    v.costPrice    != null ? Number(v.costPrice)    : undefined,
    sellingPrice: v.sellingPrice != null ? Number(v.sellingPrice) : undefined,
  };
}

export const variantApi = {
  getAll: async (page = 1, limit = 100, productId?: number) => {
    const res = await api.get('/variants', {
      params: { page, limit, showAll: 'true', ...(productId ? { productId } : {}) },
    });
    return {
      ...res.data,
      data: (res.data.data ?? []).map(normalizeVariant),
    };
  },

  getAllActive: async (productId?: number) => {
    const res = await api.get('/variants', {
      params: { showAll: 'false', ...(productId ? { productId } : {}) },
    });
    return {
      ...res.data,
      data: (res.data.data ?? []).map(normalizeVariant),
    };
  },

  getOne: async (id: number) => {
    const res = await api.get(`/variants/${id}`);
    return {
      ...res.data,
      data: normalizeVariant(res.data.data),
    };
  },

  create: async (data: CreateVariantDto) => {
    const res = await api.post('/variants', data);
    return {
      ...res.data,
      data: normalizeVariant(res.data.data),
    };
  },

  update: async (id: number, data: UpdateVariantDto) => {
    const res = await api.patch(`/variants/${id}`, data);
    return {
      ...res.data,
      data: normalizeVariant(res.data.data),
    };
  },

  delete: async (id: number) => {
    const res = await api.delete(`/variants/${id}`);
    return res.data;
  },
};