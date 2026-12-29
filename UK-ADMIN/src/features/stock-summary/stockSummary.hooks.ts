import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { stockSummaryApi, RecalculateDto } from './stockSummary.api';

const KEY = 'stockSummary';

export const useStockSummary = (variantId?: number) => {
  return useQuery({
    queryKey: [KEY, variantId],
    queryFn: () => stockSummaryApi.getStockSummary(variantId),
  });
};

export const useRecalculateStock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dto: RecalculateDto) => stockSummaryApi.recalculateStock(dto),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
    },
  });
};

export const useRecalculateAllStock = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => stockSummaryApi.recalculateAllStock(),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEY] });
    },
  });
};
