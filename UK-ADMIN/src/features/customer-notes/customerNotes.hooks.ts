import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { customerNotesApi, CreateCustomerNoteDto } from './customerNotes.api';
import { toast } from 'react-hot-toast';

const KEY = 'customerNotes';

export const useCustomerNotes = (customerId?: number) =>
  useQuery({
    queryKey: [KEY, customerId],
    queryFn: () => customerNotesApi.getAll(customerId),
  });

export const useCustomerNote = (id: number) =>
  useQuery({
    queryKey: [KEY, id],
    queryFn: () => customerNotesApi.getOne(id),
    enabled: !!id,
  });

export const useCreateCustomerNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCustomerNoteDto) => customerNotesApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Note added');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to add note'),
  });
};

export const useDeleteCustomerNote = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => customerNotesApi.delete(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: [KEY] });
      toast.success(res.message || 'Note deleted');
    },
    onError: (err: any) =>
      toast.error(err.response?.data?.message || 'Failed to delete note'),
  });
};