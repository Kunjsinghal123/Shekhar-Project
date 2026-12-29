/* ===============================================================
   QUERY KEYS — single source of truth for all TanStack Query keys
   =============================================================== */

/* ── Categories ── */
export const categoryKeys = {
  all:    ["categories"]                         as const,
  detail: (id: number) => ["categories", id]     as const,
};

/* ── Brands ── */
export const brandKeys = {
  all:    ["brands"]                             as const,
  detail: (id: number) => ["brands", id]         as const,
};

/* ── Products ── */
export const productKeys = {
  all:    ["products"]                           as const,
  lists:  () => ["products", "list"]             as const,
  list:   (filters?: Record<string, unknown>) =>
            ["products", "list", filters]        as const,
  detail: (id: number) => ["products", id]       as const,
};

/* ── Variants ── */
export const variantKeys = {
  all:     ["variants"]                          as const,
  lists:   () => ["variants", "list"]            as const,
  list:    (filters?: Record<string, unknown>) =>
             ["variants", "list", filters]       as const,
  listAll: (productId?: number) =>
             ["variants", "list-all", productId] as const,
  detail:  (id: number) => ["variants", id]      as const,
};

/* ── Items (Inventory) ── */
export const itemKeys = {
  all:    ["items"]                              as const,
  lists:  () => ["items", "list"]                as const,
  list:   (filters?: Record<string, unknown>) =>
            ["items", "list", filters]           as const,
  detail: (id: number) => ["items", id]          as const,
};

/* ── Stock Summary ── */
export const stockSummaryKeys = {
  all:    ["stockSummary"]                       as const,
  detail: (id: number) => ["stockSummary", id]   as const,
};

/* ── Sales ── */
export const saleKeys = {
  all:      ["sales"]                            as const,
  lists:    () => ["sales", "list"]              as const,
  list:     (filters?: Record<string, unknown>) =>
              ["sales", "list", filters]         as const,
  listAll:  () => ["sales", "list-all"]          as const,
  detail:   (id: number) => ["sales", id]        as const,
  payments: (saleId: number) =>
              ["sales", saleId, "payments"]      as const,
};

/* ── Purchases ── */
export const purchaseKeys = {
  all:    ["purchases"]                          as const,
  lists:  () => ["purchases", "list"]            as const,
  list:   (filters?: Record<string, unknown>) =>
            ["purchases", "list", filters]       as const,
  detail: (id: number) => ["purchases", id]      as const,
};

/* ── Invoices ── */
export const invoiceKeys = {
  all:    ["invoices"]                           as const,
  lists:  () => ["invoices", "list"]             as const,
  list:   (filters?: Record<string, unknown>) =>
            ["invoices", "list", filters]        as const,
  detail: (id: number) => ["invoices", id]       as const,
};

/* ── Invoice Communications ── */
export const invoiceCommunicationKeys = {
  all:    ["invoiceCommunications"]                         as const,
  byInvoice: (invoiceId: number) =>
               ["invoiceCommunications", invoiceId]         as const,
  detail: (id: number) => ["invoiceCommunications", id]     as const,
};

/* ── Customers ── */
export const customerKeys = {
  all:    ["customers"]                          as const,
  lists:  () => ["customers", "list"]            as const,
  list:   (filters?: Record<string, unknown>) =>
            ["customers", "list", filters]       as const,
  detail: (id: number) => ["customers", id]      as const,
};

/* ── Customer Notes ── */
export const customerNoteKeys = {
  all:       ["customerNotes"]                              as const,
  byCustomer: (customerId: number) =>
                ["customerNotes", customerId]               as const,
  detail:    (id: number) => ["customerNotes", id]          as const,
};

/* ── Payments ── */
export const paymentKeys = {
  all:    ["payments"]                           as const,
  lists:  () => ["payments", "list"]             as const,
  list:   (filters?: Record<string, unknown>) =>
            ["payments", "list", filters]        as const,
};

/* ── Models ── */
export const modelKeys = {
  all:    ["models"]                             as const,
  detail: (id: number) => ["models", id]         as const,
};

/* ── Attributes ── */
export const attributeKeys = {
  all:     ["attributes"]                        as const,
  detail:  (id: number) => ["attributes", id]    as const,
  options: (attributeId: number) =>
             ["attributes", attributeId, "options"] as const,
};

/* ── Employees ── */
export const employeeKeys = {
  all:    ["employees"]                          as const,
  detail: (id: number) => ["employees", id]      as const,
};

/* ── Attendance ── */
export const attendanceKeys = {
  all:        ["attendance"]                              as const,
  byEmployee: (employeeId: number) =>
                ["attendance", employeeId]               as const,
  detail:     (id: number) => ["attendance", id]          as const,
};

/* ── Daily Sales ── */
export const dailySalesKeys = {
  all:    ["dailySales"]                         as const,
  detail: (id: number) => ["dailySales", id]     as const,
};

/* ── Profit Loss ── */
export const profitLossKeys = {
  all:    ["profitLoss"]                         as const,
  detail: (id: number) => ["profitLoss", id]     as const,
};

/* ── Expense Categories ── */
export const expenseCategoryKeys = {
  all:    ["expenseCategories"]                          as const,
  active: ["expenseCategories", "active"]                as const,
  detail: (id: number) => ["expenseCategories", id]      as const,
};

/* ── Expenses (Other Expenses) ── */
export const expenseKeys = {
  all:    ["expenses"]                           as const,
  lists:  () => ["expenses", "list"]             as const,
  list:   (filters?: Record<string, unknown>) =>
            ["expenses", "list", filters]        as const,
  detail: (id: number) => ["expenses", id]       as const,
};

/* ── CMS ── */
export const cmsKeys = {
  all:    ["cms"]                                as const,
  detail: (id: number) => ["cms", id]            as const,
};

/* ── Vendors ── */
export const vendorKeys = {
  all:    ["vendors"]                            as const,
  detail: (id: number) => ["vendors", id]        as const,
};

/* ── States ── */
export const stateKeys = {
  all:    ["states"]                             as const,
  detail: (id: number) => ["states", id]         as const,
};

/* ── Districts ── */
export const districtKeys = {
  all:    ["districts"]                          as const,
  detail: (id: number) => ["districts", id]      as const,
};

/* ── Analytics ── */
export const analyticsKeys = {
  inventory:   ["analytics", "inventory"]        as const,
  profit:      ["analytics", "profit"]           as const,
  suggestions: ["analytics", "suggestions"]      as const,
};