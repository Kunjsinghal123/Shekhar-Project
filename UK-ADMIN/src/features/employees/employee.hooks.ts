import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { employeeApi, CreateEmployeeDto, UpdateEmployeeDto } from './employee.api';
import { toast } from 'react-hot-toast';

const KEY = 'employees';

// FIX: employeeApi.getAll() now returns Employee[] directly — no unwrap needed in page
export const useEmployees = () =>
  useQuery({
    queryKey: [KEY],
    queryFn: () => employeeApi.getAll(),
  });

export const useEmployee = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => employeeApi.getOne(id),
    enabled: !!id,
  });

export const useCreateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateEmployeeDto) => employeeApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Employee created');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to create employee'),
  });
};

export const useUpdateEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateEmployeeDto }) =>
      employeeApi.update(id, data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Employee updated');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to update employee'),
  });
};

export const useDeleteEmployee = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => employeeApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Employee deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete employee'),
  });
};