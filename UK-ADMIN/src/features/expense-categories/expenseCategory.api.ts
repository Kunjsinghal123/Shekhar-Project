import { api } from '../../lib/api-client';

export interface ExpenseCategory {
  id: number;
  name: string;
  status: 'active' | 'inactive';
  _count?: { expenses: number };
  createdAt: string;
}

export interface CreateExpenseCategoryDto {
  name: string;
  status?: 'active' | 'inactive';
}

export interface UpdateExpenseCategoryDto {
  name?: string;
  status?: 'active' | 'inactive';
}

export const expenseCategoryApi = {
  getAll: async (page = 1, limit = 100) => {
    const res = await api.get('/expense-categories', { params: { page, limit, showAll: 'true' } });
    return res.data;
  },
  getAllActive: async () => {
    const res = await api.get('/expense-categories', { params: { showAll: 'false' } });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/expense-categories/${id}`);
    return res.data;
  },
  create: async (data: CreateExpenseCategoryDto) => {
    const res = await api.post('/expense-categories', data);
    return res.data;
  },
  update: async (id: number, data: UpdateExpenseCategoryDto) => {
    const res = await api.patch(`/expense-categories/${id}`, data);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/expense-categories/${id}`);
    return res.data;
  },
};