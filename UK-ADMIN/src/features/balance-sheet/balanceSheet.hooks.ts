import { useQuery } from '@tanstack/react-query';
import { balanceSheetApi, CustomerBalance, CustomerLedger } from './balanceSheet.api';

const KEY = 'balanceSheet';

export const useCustomerBalances = () => {
  return useQuery<CustomerBalance[]>({
    queryKey: [KEY, 'balances'],
    queryFn: () => balanceSheetApi.getBalances(),
  });
};

export const useCustomerLedger = (customerId: number | null) => {
  return useQuery<CustomerLedger>({
    queryKey: [KEY, 'ledger', customerId],
    queryFn: () => balanceSheetApi.getLedger(customerId!),
    enabled: !!customerId,
  });
};
