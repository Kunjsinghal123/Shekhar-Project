import { api } from '../../lib/api-client';

export type SalePaymentMode = 'cash' | 'upi' | 'bank' | 'credit';
export type SaleStatus = 'pending' | 'completed' | 'cancelled' | 'returned';
export type InvoiceStatus = 'generated' | 'pending';

export interface SaleItem {
  id: number;
  itemId: number;
  salePrice: number;
  price: number;
  vatRate: number;      // e.g. 20.00
  netAmount: number;    // Net before tax
  vatAmount: number;    // 20% VAT amount
  grossAmount: number;  // Net + VAT
  item?: {
    id: number;
    serialNumber?: string | null;
    vendorId?: number | null;
    variant?: {
      id: number;
      name?: string;
      sku?: string;
      price?: number;
      sellingPrice?: number;
      product?: { id: number; name: string; vatRate?: number; brand?: { name: string } };
    };
    vendor?: { id: number; name: string } | null;
  } | null;
}

export interface Sale {
  id: number;
  customerId?: number | null;
  saleDate: string;
  subtotal: number;       // Net subtotal (excl. VAT)
  taxAmount: number;      // Total VAT (20%)
  discountAmount: number; // Discount amount
  grandTotal: number;     // VAT-inclusive total (subtotal - discount + tax)
  pricesIncludeVat: boolean; // true = entered prices included VAT; false = prices were net
  paidAmount: number;
  paymentMode: SalePaymentMode;
  status: SaleStatus;
  invoiceStatus: InvoiceStatus;
  remarks?: string | null;
  notes?: string | null;
  customer?: { id: number; name: string; phone: string; email?: string } | null;
  saleItems?: SaleItem[];
  createdAt: string;
}

export interface CreateSaleDto {
  customerId?: number;
  adminId?: number;
  saleDate: string;
  subtotal?: number;
  taxAmount?: number;     // 20% VAT
  discountAmount?: number;
  grandTotal: number;
  paidAmount?: number;
  pricesIncludeVat?: boolean; // Default false (VAT added on top)
  paymentMode?: SalePaymentMode;
  status?: SaleStatus;
  invoiceStatus?: InvoiceStatus;
  remarks?: string;
  items?: {
    variantId: number;
    vendorId?: number;
    quantity: number;
    salePrice: number;
  }[];
}

export type UpdateSaleDto = Partial<CreateSaleDto>;

export const saleApi = {
  getAll: async (params?: {
    customerId?: number;
    status?: SaleStatus;
    invoiceStatus?: InvoiceStatus;
    fromDate?: string;
    toDate?: string;
    variantId?: number;
    limit?: number;
  }) => {
    const p = new URLSearchParams();
    if (params?.customerId)    p.append('customerId', String(params.customerId));
    if (params?.status)        p.append('status', params.status);
    if (params?.invoiceStatus) p.append('invoiceStatus', params.invoiceStatus);
    if (params?.fromDate)      p.append('fromDate', params.fromDate);
    if (params?.toDate)        p.append('toDate', params.toDate);
    if (params?.variantId)     p.append('variantId', String(params.variantId));
    if (params?.limit)         p.append('limit', String(params.limit));
    const { data } = await api.get(`/sales?${p.toString()}`);
    return data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/sales/${id}`);
    return res.data;
  },

  summary: async (fromDate?: string, toDate?: string) => {
    const res = await api.get('/sales/summary', { params: { fromDate, toDate } });
    return res.data;
  },

  create: async (data: CreateSaleDto) => {
    const res = await api.post('/sales', data);
    return res.data;
  },

  update: async (id: number, data: UpdateSaleDto) => {
    const res = await api.patch(`/sales/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/sales/${id}`);
    return res.data;
  },
};
