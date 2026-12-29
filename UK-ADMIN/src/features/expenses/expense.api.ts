import { api } from '../../lib/api-client';

// FIX: Backend uses `date` and `description` — not expenseDate/paymentMode/remarks
export interface Expense {
  id: number;
  categoryId: number;
  adminId: number | null;
  amount: number;
  date: string;           // backend field name
  description: string | null;
  createdAt: string;
  category?: { id: number; name: string };
  admin?: { id: number; name: string; email: string } | null;
}

export interface CreateExpenseDto {
  categoryId: number;
  adminId?: number;
  amount: number;
  date?: string;          // backend field name
  description?: string;   // backend field name
}

export type UpdateExpenseDto = Partial<CreateExpenseDto>;

export const expenseApi = {
  getAll: async (
    categoryId?: number,
    fromDate?: string,
    toDate?: string,
  ) => {
    const res = await api.get('/expenses', {
      params: {
        ...(categoryId  ? { categoryId }  : {}),
        ...(fromDate    ? { fromDate }     : {}),
        ...(toDate      ? { toDate }       : {}),
      },
    });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/expenses/${id}`);
    return res.data;
  },

  create: async (data: CreateExpenseDto) => {
    const res = await api.post('/expenses', data);
    return res.data;
  },

  update: async (id: number, data: UpdateExpenseDto) => {
    const res = await api.patch(`/expenses/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/expenses/${id}`);
    return res.data;
  },

  getSummary: async (fromDate?: string, toDate?: string) => {
    const res = await api.get('/expenses/summary', {
      params: {
        ...(fromDate ? { fromDate } : {}),
        ...(toDate   ? { toDate }   : {}),
      },
    });
    return res.data;
  },
};