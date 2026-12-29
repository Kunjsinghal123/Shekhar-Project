import { api } from '../../lib/api-client';

export type InvoiceStatus = 'DRAFT' | 'SENT' | 'PAID' | 'CANCELLED';

export interface Invoice {
  id: number;
  saleId: number;
  customerId: number;
  invoiceNumber: string;
  subtotal: number;       // Net subtotal (excl. VAT)
  taxAmount: number;      // 20% UK VAT
  discountAmount: number; // Trade discount
  grandTotal: number;     // Gross payable (subtotal - discount + taxAmount)
  status: InvoiceStatus;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  customer?: { id: number; name: string; phone: string; email: string; address?: string } | null;
  sale?: {
    id: number;
    saleDate?: string;
    saleItems?: any[];
    payments?: any[];
    pricesIncludeVat?: boolean;
  } | null;
  communications?: any[];
}

export interface CreateInvoiceDto {
  saleId: number;
  customerId: number;
  subtotal?: number;
  taxAmount?: number;     // 20% VAT
  discountAmount?: number;
  grandTotal?: number;
  status?: InvoiceStatus;
  invoiceNumber?: string;
  notes?: string;
}

export type UpdateInvoiceDto = Partial<Omit<CreateInvoiceDto, 'saleId' | 'customerId'>>;

export const invoiceApi = {
  getAll: async (params?: { status?: InvoiceStatus }) => {
    const res = await api.get('/invoices', { params });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/invoices/${id}`);
    return res.data;
  },
  create: async (data: CreateInvoiceDto) => {
    const payload: CreateInvoiceDto = {
      ...data,
      invoiceNumber: data.invoiceNumber?.trim() || undefined,
    };
    const res = await api.post('/invoices', payload);
    return res.data;
  },
  update: async (id: number, data: UpdateInvoiceDto) => {
    const payload: UpdateInvoiceDto = {
      ...data,
      invoiceNumber: data.invoiceNumber?.trim() || undefined,
    };
    const res = await api.patch(`/invoices/${id}`, payload);
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/invoices/${id}`);
    return res.data;
  },
};
