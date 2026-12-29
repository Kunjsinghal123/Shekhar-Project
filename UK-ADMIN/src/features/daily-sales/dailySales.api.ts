import { api } from '../../lib/api-client';

export interface DailySales {
  id: number;
  date: string;           // backend field is `date`, not `saleDate`
  totalSales: number;
  totalOrders: number;
  totalPayments: number;  // backend field is `totalPayments`, not `totalProfit`
  createdAt: string;
  updatedAt: string;
}

export interface AggregateDto {
  date: string;       // 'YYYY-MM-DD'
}

export const dailySalesApi = {
  getAll: async (fromDate?: string, toDate?: string) => {
    const res = await api.get('/daily-sales', {
      params: {
        ...(fromDate   ? { fromDate }   : {}),  // backend uses fromDate not from
        ...(toDate     ? { toDate }     : {}),  // backend uses toDate not to
      },
    });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/daily-sales/${id}`);
    return res.data;
  },

  // Backend creates/updates via POST /daily-sales/aggregate (upsert)
  aggregate: async (data: AggregateDto) => {
    const res = await api.post('/daily-sales/aggregate', data);
    return res.data;
  },
};