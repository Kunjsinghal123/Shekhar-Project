import { api } from '../../lib/api-client';

export interface CustomerBalance {
  id: number;
  name: string;
  phone: string | null;
  totalPurchases: number; // Invoiced Gross (inc. 20% UK VAT)
  totalPaid: number;      // Cleared receipts
  balance: number;        // Outstanding receivable
}

export interface LedgerEntry {
  id: number;
  date: string;
  description: string;   // Includes Net + 20% VAT breakdown
  debit: number;
  credit: number;
  paymentMode: string;
  runningBalance: number;
}

export interface CustomerLedger {
  customer: {
    id: number;
    name: string;
    phone: string | null;
  };
  ledger: LedgerEntry[];
}

export const balanceSheetApi = {
  /**
   * Retrieves all customer balances.
   * Defensively normalizes responses whether backend returns direct array, { data: [...] }, or { success: true, data: [...] }.
   */
  getBalances: async (): Promise<CustomerBalance[]> => {
    const res = await api.get('/customers/balances');
    const raw = res.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    if (Array.isArray(raw?.data?.data)) return raw.data.data;
    return [];
  },

  /**
   * Retrieves individual customer ledger statements with UK 20% VAT line breakdown.
   */
  getLedger: async (customerId: number): Promise<CustomerLedger> => {
    const res = await api.get(`/customers/${customerId}/ledger`);
    const raw = res.data;
    const payload = raw?.data?.ledger
      ? raw.data
      : raw?.ledger
      ? raw
      : raw?.data?.data?.ledger
      ? raw.data.data
      : raw;

    const customer = payload?.customer || raw?.customer || { id: customerId, name: 'Customer', phone: '' };
    const ledger = Array.isArray(payload?.ledger)
      ? payload.ledger
      : Array.isArray(raw?.ledger)
      ? raw.ledger
      : [];

    return {
      customer,
      ledger,
    };
  },
};
