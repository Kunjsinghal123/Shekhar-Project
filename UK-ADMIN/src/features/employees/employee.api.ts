import { api } from '../../lib/api-client';

export interface Employee {
  id: number;
  employeeCode: string;
  name: string;
  mobile?: string | null;
  email?: string | null;
  address?: string | null;
  designation?: string | null;
  salary?: number | null;
  joiningDate?: string | null;
  status: 'active' | 'inactive';
  createdAt: string;
}

export interface CreateEmployeeDto {
  employeeCode?: string;
  name: string;
  mobile?: string;
  email?: string;
  address?: string;
  designation?: string;
  salary?: number;
  joiningDate?: string;
  status?: 'active' | 'inactive';
}

export type UpdateEmployeeDto = Partial<CreateEmployeeDto>;

export const employeeApi = {
  // FIX: unwrap res.data?.data so hooks/pages always get Employee[] directly
  getAll: async (): Promise<Employee[]> => {
    const res = await api.get('/employees');
    return res.data?.data ?? res.data ?? [];
  },

  getOne: async (id: number): Promise<Employee> => {
    const res = await api.get(`/employees/${id}`);
    return res.data?.data ?? res.data;
  },

  create: async (data: CreateEmployeeDto) => {
    const res = await api.post('/employees', data);
    return res.data; // keep full { success, message, data } for toast in hooks
  },

  update: async (id: number, data: UpdateEmployeeDto) => {
    const res = await api.patch(`/employees/${id}`, data);
    return res.data; // keep full { success, message, data } for toast in hooks
  },

  delete: async (id: number) => {
    const res = await api.delete(`/employees/${id}`);
    return res.data; // keep full { success, message } for toast in hooks
  },
};