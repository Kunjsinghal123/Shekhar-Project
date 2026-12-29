import { api } from '../../lib/api-client';

export type CustomerOrderStatus = 'pending' | 'purchased' | 'fulfilled' | 'cancelled';

export interface CustomerOrderItem {
  id: number;
  customerOrderId: number;
  variantId: number;
  quantity: number;
  fulfilledQty: number;
  targetPrice?: number | null;  // Net target procurement cost
  sellingPrice?: number | null; // Net target customer selling price
  vatRate?: number | null;      // 20%
  status: string;
  notes?: string | null;
  variant?: {
    id: number;
    sku: string;
    name?: string | null;
    sellingPrice?: number | null;
    costPrice?: number | null;
    product?: { id: number; name: string; vatRate?: number } | null;
  } | null;
}

export interface CustomerOrder {
  id: number;
  orderNo: string;
  customerId: number;
  orderDate: string;
  expectedDate?: string | null;
  status: CustomerOrderStatus;
  priority: 'normal' | 'urgent' | string;
  advanceAmount: number;
  subtotal: number;       // Net subtotal (excl. VAT)
  vatAmount: number;      // 20% VAT
  totalAmount: number;    // Gross total (VAT-inclusive)
  pricesIncludeVat: boolean;
  remarks?: string | null;
  customer?: { id: number; name: string; phone?: string | null; email?: string | null; address?: string | null } | null;
  orderItems?: CustomerOrderItem[];
  purchases?: Array<{ id: number; invoiceNo?: string | null; status: string; purchaseDate: string; totalAmount: number }>;
  createdAt: string;
  updatedAt: string;
}

export interface PendingDemandItem {
  orderItemId: number;
  customerOrderId: number;
  orderNo: string;
  customerId: number;
  customerName: string;
  customerPhone?: string | null;
  variantId: number;
  sku: string;
  variantName?: string | null;
  productName: string;
  quantity: number;
  targetPrice?: number | null;
  sellingPrice?: number | null;
  priority: string;
  orderDate: string;
  expectedDate?: string | null;
  notes?: string | null;
}

export interface CreateCustomerOrderItemDto {
  variantId: number;
  quantity: number;
  targetPrice?: number;
  sellingPrice?: number;
  notes?: string;
}

export interface CreateCustomerOrderDto {
  customerId: number;
  orderDate?: string;
  expectedDate?: string;
  priority?: string;
  advanceAmount?: number;
  subtotal?: number;
  vatAmount?: number;
  totalAmount?: number;
  pricesIncludeVat?: boolean;
  remarks?: string;
  items: CreateCustomerOrderItemDto[];
}

export interface UpdateCustomerOrderDto extends Partial<CreateCustomerOrderDto> {
  status?: CustomerOrderStatus;
}

export const customerOrderApi = {
  getAll: async (params?: { customerId?: number; status?: CustomerOrderStatus; priority?: string; search?: string }) => {
    const res = await api.get('/customer-orders', { params });
    return res.data;
  },
  getPendingDemands: async (customerId?: number) => {
    const res = await api.get('/customer-orders/pending-demands', { params: { customerId } });
    return res.data;
  },
  getOne: async (id: number) => {
    const res = await api.get(`/customer-orders/${id}`);
    return res.data;
  },
  create: async (data: CreateCustomerOrderDto) => {
    const res = await api.post('/customer-orders', data);
    return res.data;
  },
  update: async (id: number, data: UpdateCustomerOrderDto) => {
    const res = await api.patch(`/customer-orders/${id}`, data);
    return res.data;
  },
  updateStatus: async (id: number, status: CustomerOrderStatus) => {
    const res = await api.patch(`/customer-orders/${id}/status`, { status });
    return res.data;
  },
  delete: async (id: number) => {
    const res = await api.delete(`/customer-orders/${id}`);
    return res.data;
  },
};
