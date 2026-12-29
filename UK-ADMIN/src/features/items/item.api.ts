import { api } from '../../lib/api-client';

export type ItemStatus = 'IN_STOCK' | 'SOLD';

export interface Item {
  id: number;
  variantId: number;
  vendorId?: number | null;
  serialNo?: string | null;
  purchasePrice?: number | null;
  salePrice?: number | null;
  status: ItemStatus;
  variant?: { sku: string };
  vendor?: { id: number; name: string } | null;
  customerId?: number | null;
  customer?: { id: number; name: string; phone?: string | null } | null;
  attributes?: { attribute: { code: string }; value: string }[];
  purchaseItem?: {
    purchase?: {
      vendorId?: number | null;
      vendor?: { id: number; name: string } | null;
      customerId?: number | null;
      customer?: { id: number; name: string; phone?: string | null } | null;
      customerOrder?: { id: number; orderNo: string; priority?: string | null } | null;
    } | null;
  } | null;
  saleItem?: {
    sale?: {
      customerId?: number | null;
      customer?: { id: number; name: string; phone?: string | null } | null;
    } | null;
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemDto {
  variantId: number;
  customerId?: number | null;
  serialNo?: string;
  purchasePrice?: number;
  salePrice?: number;
  status?: ItemStatus;
}

export type UpdateItemDto = Partial<CreateItemDto> & {
  status?: ItemStatus;
};

const toBackendPayload = (data: CreateItemDto) => ({
  variantId:     Number(data.variantId),
  customerId:    data.customerId !== undefined ? (data.customerId ? Number(data.customerId) : null) : undefined,
  serialNo:      data.serialNo,
  purchasePrice: data.purchasePrice ? Number(data.purchasePrice) : undefined,
  salePrice:     data.salePrice     ? Number(data.salePrice)     : undefined,
  status:        data.status,
  attributes: [],
});

const fromBackendResponse = (item: any): Item => ({
  ...item,
  salePrice: item.salePrice ?? null,
});

export const itemApi = {
  getAll: async (params?: { variantId?: number; status?: ItemStatus }) => {
    const res = await api.get('/items', { params });
    const items = Array.isArray(res.data) ? res.data : (res.data?.data || []);
    return items.map(fromBackendResponse);
  },

  getOne: async (id: number) => {
    const res = await api.get(`/items/${id}`);
    return fromBackendResponse(res.data);
  },

  create: async (data: CreateItemDto) => {
    const res = await api.post('/items', toBackendPayload(data));
    return fromBackendResponse(res.data);
  },

  update: async (id: number, data: UpdateItemDto) => {
    const res = await api.patch(`/items/${id}`, toBackendPayload(data as CreateItemDto));
    return fromBackendResponse(res.data);
  },

  delete: async (id: number) => {
    const res = await api.delete(`/items/${id}`);
    return res.data;
  },
};