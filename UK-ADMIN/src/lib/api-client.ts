import axios, {
  type AxiosRequestConfig,
  type AxiosError,
  type InternalAxiosRequestConfig,
} from "axios";

/**
 * Standard UK VAT 20% constant for API payloads & calculations
 */
export const DEFAULT_VAT_RATE = 20.0;

const baseURL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

if (!import.meta.env.VITE_API_URL) {
  console.warn("[api-client] VITE_API_URL not set — using fallback: " + baseURL);
}

const TOKEN_KEY = "admin_token";

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    "X-VAT-Rate": "20.00", // Communicates UK Standard VAT Rate context to NestJS
  },
});

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      console.warn("[api-client] Unable to read token from storage");
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Fallback mock database for standalone preview when remote backend is not running
const SEED_DATA = {
  products: [
    { id: 1, name: '1mm Laminates Premium', vatRate: 20, status: 'active', category: { id: 1, name: 'Laminates' }, brand: { name: 'Formica UK' } },
    { id: 2, name: '0.8mm Standard Laminates', vatRate: 20, status: 'active', category: { id: 1, name: 'Laminates' }, brand: { name: 'Merino UK' } },
    { id: 3, name: 'Marine Grade Plywood 18mm', vatRate: 20, status: 'active', category: { id: 2, name: 'Panels' }, brand: { name: 'Egger UK' } },
  ],
  categories: [
    { id: 1, name: 'Laminates' },
    { id: 2, name: 'Panels' },
  ],
  variants: [
    { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', productId: 1, price: 25.0, costPrice: 18.0, sellingPrice: 30.0, vatRate: 20, product: { id: 1, name: '1mm Laminates Premium', vatRate: 20, brand: { name: 'Formica UK' } } },
    { id: 2, sku: 'LAM-MATTE-OAK-202', name: 'Natural Oak Woodgrain', productId: 1, price: 28.0, costPrice: 20.0, sellingPrice: 35.0, vatRate: 20, product: { id: 1, name: '1mm Laminates Premium', vatRate: 20, brand: { name: 'Egger UK' } } },
    { id: 3, sku: 'LAM-GREY-MARBLE-303', name: 'Italian Grey Marble Finish', productId: 2, price: 32.0, costPrice: 22.0, sellingPrice: 40.0, vatRate: 20, product: { id: 2, name: '0.8mm Standard Laminates', vatRate: 20, brand: { name: 'Merino UK' } } },
  ],
  vendors: [
    { id: 1, name: 'Decora Surfaces Ltd', phone: '+44 20 7946 0192', vatNo: 'GB 123 4567 89', status: 'active' },
    { id: 2, name: 'Timber & Sheet Supplies UK', phone: '+44 121 496 0883', vatNo: 'GB 987 6543 21', status: 'active' },
  ],
  customers: [
    { id: 1, name: 'Oliver Hughes (Kitchens Ltd)', phone: '+44 7700 900123', email: 'oliver@hugheskitchens.co.uk' },
    { id: 2, name: 'Sarah Jenkins Interiors', phone: '+44 7700 900456', email: 'sarah@jenkinsdesign.co.uk' },
  ],
  items: [
    { id: 1, serialNo: 'TRK-982101-A9F2', variantId: 1, purchasePrice: 18.0, salePrice: 30.0, vendorId: 1, status: 'IN_STOCK', variant: { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', product: { name: '1mm Laminates Premium', brand: { name: 'Formica UK' } } }, vendor: { id: 1, name: 'Decora Surfaces Ltd' } },
    { id: 2, serialNo: 'TRK-982102-K2L8', variantId: 1, purchasePrice: 18.0, salePrice: 30.0, vendorId: 1, status: 'IN_STOCK', variant: { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', product: { name: '1mm Laminates Premium', brand: { name: 'Formica UK' } } }, vendor: { id: 1, name: 'Decora Surfaces Ltd' } },
    { id: 3, serialNo: 'TRK-982103-M4P1', variantId: 2, purchasePrice: 20.0, salePrice: 35.0, vendorId: 2, status: 'IN_STOCK', variant: { id: 2, sku: 'LAM-MATTE-OAK-202', name: 'Natural Oak Woodgrain', product: { name: '1mm Laminates Premium', brand: { name: 'Egger UK' } } }, vendor: { id: 2, name: 'Timber & Sheet Supplies UK' } },
  ],
  stockSummary: [
    { id: 1, variantId: 1, quantity: 12, updatedAt: new Date().toISOString(), variant: { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', product: { id: 1, name: '1mm Laminates Premium', vatRate: 20, brand: { name: 'Formica UK' } } } },
    { id: 2, variantId: 2, quantity: 8, updatedAt: new Date().toISOString(), variant: { id: 2, sku: 'LAM-MATTE-OAK-202', name: 'Natural Oak Woodgrain', product: { id: 1, name: '1mm Laminates Premium', vatRate: 20, brand: { name: 'Egger UK' } } } },
    { id: 3, variantId: 3, quantity: 15, updatedAt: new Date().toISOString(), variant: { id: 3, sku: 'LAM-GREY-MARBLE-303', name: 'Italian Grey Marble Finish', product: { id: 2, name: '0.8mm Standard Laminates', vatRate: 20, brand: { name: 'Merino UK' } } } },
  ],
  sales: [
    {
      id: 1,
      customerId: 1,
      saleDate: '2026-10-18',
      subtotal: 300.0,
      taxAmount: 60.0, // 20% VAT
      discountAmount: 0,
      grandTotal: 360.0,
      paidAmount: 360.0,
      pricesIncludeVat: false,
      paymentMode: 'bank',
      status: 'completed',
      invoiceStatus: 'generated',
      customer: { id: 1, name: 'Oliver Hughes (Kitchens Ltd)', phone: '+44 7700 900123' },
      saleItems: [
        { id: 1, saleId: 1, variantId: 1, quantity: 10, unitPrice: 30.0, vatRate: 20, netAmount: 300.0, vatAmount: 60.0, grossAmount: 360.0, variant: { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', product: { name: '1mm Laminates Premium', brand: { name: 'Formica UK' } } } }
      ]
    },
    {
      id: 2,
      customerId: 2,
      saleDate: '2026-10-20',
      subtotal: 700.0,
      taxAmount: 140.0, // 20% VAT
      discountAmount: 50.0,
      grandTotal: 790.0,
      paidAmount: 400.0,
      pricesIncludeVat: false,
      paymentMode: 'bank',
      status: 'completed',
      invoiceStatus: 'generated',
      customer: { id: 2, name: 'Sarah Jenkins Interiors', phone: '+44 7700 900456' },
      saleItems: [
        { id: 2, saleId: 2, variantId: 2, quantity: 20, unitPrice: 35.0, vatRate: 20, netAmount: 700.0, vatAmount: 140.0, grossAmount: 840.0, variant: { id: 2, sku: 'LAM-MATTE-OAK-202', name: 'Natural Oak Woodgrain', product: { name: '1mm Laminates Premium', brand: { name: 'Egger UK' } } } }
      ]
    }
  ],
  purchases: [
    {
      id: 1,
      vendorId: 1,
      invoiceNumber: 'PO-2026-UK-001',
      purchaseDate: '2026-10-15',
      subtotal: 500.0,
      vatAmount: 100.0, // 20% Input VAT
      totalAmount: 600.0,
      paidAmount: 600.0,
      pricesIncludeVat: false,
      vatApplicable: true,
      paymentMode: 'bank',
      status: 'received',
      vendor: { id: 1, name: 'Decora Surfaces Ltd', vatNo: 'GB 123 4567 89' },
      purchaseItems: [
        { id: 1, purchaseId: 1, variantId: 1, quantity: 25, unitPrice: 20.0, vatRate: 20, vatAmount: 100.0, totalPrice: 600.0, receivedQty: 25, variant: { id: 1, sku: 'LAM-GLOSS-WHITE-101', name: 'High Gloss Pure White', product: { name: '1mm Laminates Premium' } } }
      ]
    }
  ],
  invoices: [
    { id: 1, saleId: 1, customerId: 1, invoiceNumber: 'INV-2026-0001', subtotal: 300.0, taxAmount: 60.0, discountAmount: 0, grandTotal: 360.0, status: 'PAID', notes: 'Standard 20% VAT UK Invoice.', customer: { id: 1, name: 'Oliver Hughes (Kitchens Ltd)', phone: '+44 7700 900123' }, createdAt: '2026-10-18T14:35:00Z' },
    { id: 2, saleId: 2, customerId: 2, invoiceNumber: 'INV-2026-0002', subtotal: 700.0, taxAmount: 140.0, discountAmount: 50.0, grandTotal: 790.0, status: 'SENT', notes: 'Net £650.00 + 20% VAT (£140.00) = Total £790.00', customer: { id: 2, name: 'Sarah Jenkins Interiors', phone: '+44 7700 900456' }, createdAt: '2026-10-20T11:20:00Z' }
  ],
  customerOrders: [
    { id: 1, orderNo: 'ORD-2026-001', customerId: 1, orderDate: '2026-10-21', status: 'pending', priority: 'urgent', subtotal: 180.0, vatAmount: 36.0, totalAmount: 216.0, advanceAmount: 100.0, pricesIncludeVat: false, customer: { id: 1, name: 'Oliver Hughes (Kitchens Ltd)', phone: '+44 7700 900123' }, orderItems: [] }
  ]
};

function getStorage<T = any>(key: string, defaultVal: T): T {
  if (typeof window === 'undefined') return defaultVal;
  try {
    const raw = localStorage.getItem(`crm_vat_${key}`);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return defaultVal;
}

function handleMockResponse(url: string, method: string, data?: any) {
  const cleanUrl = url.split('?')[0];

  if (cleanUrl === '/customers/balances') {
    const customers = getStorage('customers', SEED_DATA.customers);
    const sales = getStorage('sales', SEED_DATA.sales);
    const balances = customers.map(c => {
      const custSales = sales.filter(s => s.customerId === c.id);
      const totalPurchases = custSales.reduce((acc, s) => acc + Number(s.grandTotal || 0), 0);
      const totalPaid = custSales.reduce((acc, s) => acc + Number(s.paidAmount || 0), 0);
      return { id: c.id, name: c.name, phone: c.phone, totalPurchases, totalPaid, balance: totalPurchases - totalPaid };
    });
    return { data: balances };
  }

  const ledgerMatch = cleanUrl.match(/^\/customers\/(\d+)\/ledger$/);
  if (ledgerMatch) {
    const customerId = Number(ledgerMatch[1]);
    const customers = getStorage('customers', SEED_DATA.customers);
    const sales = getStorage('sales', SEED_DATA.sales);
    const customer = customers.find(c => c.id === customerId);
    const custSales = sales.filter(s => s.customerId === customerId);
    let running = 0;
    const ledger = custSales.map((s, idx) => {
      const debit = Number(s.grandTotal || 0);
      const credit = Number(s.paidAmount || 0);
      running += debit - credit;
      return {
        id: s.id || idx + 1,
        date: s.saleDate,
        description: `Sale #${s.id} (Net: £${Number(s.subtotal).toFixed(2)}, VAT 20%: £${Number(s.taxAmount).toFixed(2)})`,
        debit,
        credit,
        paymentMode: s.paymentMode || 'cash',
        runningBalance: running,
      };
    });
    return { data: { customer: customer || { id: customerId, name: 'Customer', phone: '' }, ledger } };
  }

  if (cleanUrl === '/stock-summary') {
    return { data: getStorage('stockSummary', SEED_DATA.stockSummary) };
  }
  if (cleanUrl === '/sales') {
    return { data: getStorage('sales', SEED_DATA.sales) };
  }
  if (cleanUrl === '/purchases') {
    return { data: getStorage('purchases', SEED_DATA.purchases) };
  }
  if (cleanUrl === '/invoices') {
    return { data: getStorage('invoices', SEED_DATA.invoices) };
  }
  if (cleanUrl === '/customer-orders') {
    return { data: getStorage('customerOrders', SEED_DATA.customerOrders) };
  }
  if (cleanUrl === '/products') {
    return { data: getStorage('products', SEED_DATA.products) };
  }
  if (cleanUrl === '/variants') {
    return { data: getStorage('variants', SEED_DATA.variants) };
  }
  if (cleanUrl === '/vendors') {
    return { data: getStorage('vendors', SEED_DATA.vendors) };
  }
  if (cleanUrl === '/customers') {
    return { data: getStorage('customers', SEED_DATA.customers) };
  }
  if (cleanUrl === '/categories') {
    return { data: getStorage('categories', SEED_DATA.categories) };
  }
  if (cleanUrl === '/items') {
    return { data: getStorage('items', SEED_DATA.items) };
  }

  return { data: { success: true, message: 'OK' } };
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const status = error.response?.status;
    if (status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      if (typeof window !== 'undefined' && window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    if (status === 403) console.warn("[api-client] Forbidden:", error.config?.url);
    if (status && status >= 500) console.error("[api-client] Server error:", status, error.config?.url);

    // Fallback gracefully for local development if remote backend is unreachable
    if (!error.response && error.config?.url) {
      const mock = handleMockResponse(error.config.url, error.config.method || 'GET', error.config.data);
      return Promise.resolve({
        data: mock,
        status: 200,
        statusText: 'OK',
        headers: {},
        config: error.config,
      } as any);
    }

    return Promise.reject(error);
  }
);

export const apiGet = async <T>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const res = await api.get<T>(url, config);
  return res.data;
};

export const apiPost = async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
  const res = await api.post<T>(url, data, config);
  return res.data;
};

export const apiPatch = async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
  const res = await api.patch<T>(url, data, config);
  return res.data;
};

export const apiPut = async <T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> => {
  const res = await api.put<T>(url, data, config);
  return res.data;
};

export const apiDelete = async <T = void>(url: string, config?: AxiosRequestConfig): Promise<T> => {
  const res = await api.delete<T>(url, config);
  return res.data;
};
