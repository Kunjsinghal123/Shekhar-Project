import { api } from '../../lib/api-client';

export type PaymentMode = 'cash' | 'upi' | 'bank' | 'credit';
export type PurchaseStatus = 'pending' | 'received' | 'partial' | 'cancelled';

export interface PurchaseItem {
  id: number;
  variantId?: number;
  itemId?: number;
  quantity: number;
  purchasePrice: number; // Net unit cost
  sellingPrice?: number | null;
  vatRate?: number;      // 20%
  vatAmount?: number;    // Line VAT amount
  item?: {
    variant?: { id: number; sku: string; name?: string; product?: { name: string } } | null;
    vendorId?: number | null;
    vendor?: { id: number; name: string } | null;
  } | null;
  variant?: { id: number; sku: string; name?: string; product?: { name: string } } | null;
}

export interface Purchase {
  id: number;
  vendorId?: number | null;
  customerId?: number | null;
  customerOrderId?: number | null;
  purchaseDate: string;
  subtotal: number;       // Net subtotal before VAT
  vatAmount: number;      // Total VAT (20%)
  totalAmount: number;    // Total payable (VAT-inclusive)
  pricesIncludeVat: boolean; // true = entered prices included VAT
  vatApplicable: boolean;    // true = VAT applies (20%); false = 0% VAT / exempt
  paidAmount: number;
  paymentMode: PaymentMode;
  status: PurchaseStatus;
  invoiceNo?: string | null;
  remarks?: string | null;
  vendor?: { id: number; name: string; phone?: string; vatNo?: string } | null;
  customer?: { id: number; name: string } | null;
  customerOrder?: { id: number; orderNo: string; status: string; priority: string } | null;
  purchaseItems?: PurchaseItem[];
  createdAt: string;
}

export interface CreatePurchaseItemDto {
  variantId: number;
  brandId?: number;
  quantity?: number;
  purchasePrice: number; // Entered unit price
  sellingPrice?: number;
  vendorId?: number;
  vatRate?: number;
}

export interface CreatePurchaseDto {
  vendorId?: number;
  customerId?: number;
  customerOrderId?: number;
  purchaseDate: string;
  subtotal?: number;
  vatAmount?: number;
  totalAmount: number;
  paidAmount?: number;
  pricesIncludeVat?: boolean; // Default false (exclusive)
  vatApplicable?: boolean;    // Default true (20% VAT applies)
  paymentMode?: PaymentMode;
  status?: PurchaseStatus;
  invoiceNo?: string;
  remarks?: string;
  items: CreatePurchaseItemDto[];
}

export type UpdatePurchaseDto = Partial<Omit<CreatePurchaseDto, 'items'>> & {
  items?: CreatePurchaseItemDto[];
};

export const purchaseApi = {
  getAll: async (params?: {
    vendorId?: number;
    status?: PurchaseStatus;
    variantId?: number;
    limit?: number;
    fromDate?: string;
    toDate?: string;
  }) => {
    const res = await api.get('/purchases', { params });
    return res.data;
  },

  getOne: async (id: number) => {
    const res = await api.get(`/purchases/${id}`);
    return res.data;
  },

  create: async (data: CreatePurchaseDto) => {
    const res = await api.post('/purchases', data);
    return res.data;
  },

  update: async (id: number, data: UpdatePurchaseDto) => {
    const res = await api.patch(`/purchases/${id}`, data);
    return res.data;
  },

  delete: async (id: number) => {
    const res = await api.delete(`/purchases/${id}`);
    return res.data;
  },
};
