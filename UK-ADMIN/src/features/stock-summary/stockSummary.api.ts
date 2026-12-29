import { api } from '../../lib/api-client';

export interface StockSummary {
  id: number;
  variantId: number;
  quantity: number;
  updatedAt: string;
  variant?: {
    id: number;
    sku: string;
    name: string;
    product?: {
      id: number;
      name: string;
      vatRate?: number;
      brand?: {
        name: string;
      };
    };
  };
}

export type StockSummaryItem = StockSummary;

export interface RecalculateDto {
  variantId: number;
}

export const stockSummaryApi = {
  getStockSummary: async (variantId?: number) => {
    const res = await api.get('/stock-summary', { params: variantId ? { variantId } : undefined });
    return res.data;
  },
  recalculateStock: async (dto: RecalculateDto) => {
    const res = await api.post(`/stock-summary/recalculate/${dto.variantId}`);
    return res.data;
  },
  recalculateAllStock: async () => {
    const res = await api.post('/stock-summary/recalculate-all');
    return res.data;
  },
};
