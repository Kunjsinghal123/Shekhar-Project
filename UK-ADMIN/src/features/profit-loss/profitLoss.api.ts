import { api } from '../../lib/api-client';

export interface ProfitLoss {
  id: number;
  date: string;           // backend: `date`, NOT `reportDate`
  totalRevenue: number;   // backend: `totalRevenue`, NOT `totalSales`
  totalCost: number;      // backend: `totalCost`, NOT `totalPurchase`
  totalExpenses: number;  // backend: `totalExpenses`, NOT `otherExpense`
  netProfit: number;
  notes?: string | null;  // backend: `notes`, NOT `remarks`
  createdAt: string;
  updatedAt: string;
}

export interface CreateProfitLossDto {
  date: string;           // 'YYYY-MM-DD'
  totalRevenue?: number;
  totalCost?: number;
  totalExpenses?: number;
  netProfit?: number;
  notes?: string;
}

export interface UpdateProfitLossDto {
  date?: string;
  totalRevenue?: number;
  totalCost?: number;
  totalExpenses?: number;
  netProfit?: number;
  notes?: string;
}

export const profitLossApi = {
  getAll: async (fromDate?: string, toDate?: string) => {
    const res = await api.get('/profit-loss', {
      params: {
        ...(fromDate   ? { fromDate }   : {}),
        ...(toDate     ? { toDate }     : {}),
      },
    });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/profit-loss/${id}`);
    return res.data;
  },

  calculate: async (fromDate: string, toDate: string) => {
    const res = await api.get('/profit-loss/calculate', {
      params: { fromDate, toDate },
    });
    return res.data;
  },

  create: async (data: CreateProfitLossDto) => {
    const res = await api.post('/profit-loss', data);
    return res.data;
  },

  update: async (id: number, data: UpdateProfitLossDto) => {
    const res = await api.patch(`/profit-loss/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/profit-loss/${id}`);
    return res.data;
  },
};