import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { attendanceApi, CreateAttendanceDto, UpdateAttendanceDto } from './attendance.api';
import { toast } from 'react-hot-toast';

const KEY = 'attendance';

export const useAttendances = (params?: { employeeId?: number; date?: string }) =>
  useQuery({ queryKey: [KEY, params], queryFn: () => attendanceApi.getAll(params) });

export const useCreateAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAttendanceDto) => attendanceApi.create(data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attendance marked'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
};

export const useUpdateAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateAttendanceDto }) => attendanceApi.update(id, data),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attendance updated'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
};

export const useDeleteAttendance = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => attendanceApi.delete(id),
    onSuccess: (res) => { qc.invalidateQueries({ queryKey: [KEY] }); toast.success(res.message || 'Attendance deleted'); },
    onError: (err: any) => toast.error(err.response?.data?.message || 'Failed'),
  });
};