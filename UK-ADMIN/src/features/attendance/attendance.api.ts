import { api } from '../../lib/api-client';

export type AttendanceStatus = 'present' | 'absent' | 'half_day' | 'leave';

export interface Attendance {
  id: number;
  employeeId: number;
  attendanceDate: string;
  checkIn?: string | null;
  checkOut?: string | null;
  status: AttendanceStatus;
  remarks?: string | null;
  employee?: { id: number; name: string; employeeCode: string } | null;
}

export interface CreateAttendanceDto {
  employeeId: number;
  attendanceDate: string;
  checkIn?: string;
  checkOut?: string;
  status?: AttendanceStatus;
  remarks?: string;
}

export type UpdateAttendanceDto = Partial<CreateAttendanceDto>;

export const attendanceApi = {
  getAll: async (params?: { employeeId?: number; date?: string }) => {
    const res = await api.get('/attendance', { params });
    return res.data;
  },
  getOne: async (id: number) => { const res = await api.get(`/attendance/${id}`); return res.data; },
  create: async (data: CreateAttendanceDto) => { const res = await api.post('/attendance', data); return res.data; },
  update: async (id: number, data: UpdateAttendanceDto) => { const res = await api.patch(`/attendance/${id}`, data); return res.data; },
  delete: async (id: number) => { const res = await api.delete(`/attendance/${id}`); return res.data; },
};