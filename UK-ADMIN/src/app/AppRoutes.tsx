import { Routes, Route, Navigate } from "react-router-dom"
import { lazy, Suspense } from "react"

import ProtectedRoute from "../routes/ProtectedRoute"
import AdminLayout from "../layout/AdminLayout"

/* ================= AUTH ================= */
const LoginPage = lazy(() => import("../features/auth/LoginPage"))

/* ================= CATALOG ================= */
const BrandPage = lazy(() => import("../features/brands/BrandPage"))
const CategoryPage = lazy(() => import("../features/categories/CategoryPage"))
const ModelPage = lazy(() => import("../features/models/ModelPage"))

/* ================= PRODUCTS ================= */
const ProductPage = lazy(() => import("../features/products/ProductPage"))

/* ================= VARIANTS ================= */
const VariantPage = lazy(() => import("../features/variants/VariantPage"))

/* ================= ITEMS / INVENTORY ================= */
const ItemPage = lazy(() => import("../features/items/ItemPage"))

/* ================= ATTRIBUTES ================= */
const AttributePage = lazy(() => import("../features/attributes/AttributePage"))
const AttributeOptionPage = lazy(() => import("../features/attribute-options/AttributeOptionPage"))

/* ================= CRM ================= */
const CustomerPage = lazy(() => import("../features/customers/CustomerPage"))
const CustomerNotesPage = lazy(() => import("../features/customer-notes/CustomerNotesPage"))
const BalanceSheetPage = lazy(() => import("../features/balance-sheet/BalanceSheetPage"))

/* ================= VENDORS ================= */
const VendorPage = lazy(() => import("../features/vendors/VendorPage"))

/* ================= EMPLOYEES ================= */
// const EmployeePage = lazy(() => import("../features/employees/EmployeePage"))
// const AttendancePage = lazy(() => import("../features/attendance/AttendancePage"))

/* ================= PURCHASES ================= */
const PurchasePage = lazy(() => import("../features/purchases/PurchasePage"))

/* ================= SALES ================= */
const SalePage = lazy(() => import("../features/sales/SalePage"))

/* ================= INVOICES ================= */
const InvoicePage = lazy(() => import("../features/invoices/InvoicePage"))
const InvoiceCommunicationsPage = lazy(() => import("../features/invoice-communications/InvoiceCommunicationsPage"))

/* ================= REPORTS & ORDERS ================= */
const CustomerOrderPage = lazy(() => import("../features/customer-orders/CustomerOrderPage"))
const StockSummaryPage = lazy(() => import("../features/stock-summary/StockSummaryPage"))
const OrderBookPage = lazy(() => import("../features/order-book/OrderBookPage"))
// const DailySalesPage = lazy(() => import("../features/daily-sales/DailySalesPage"))
// const ProfitLossPage = lazy(() => import("../features/profit-loss/ProfitLossPage"))

/* ================= EXPENSES ================= */
// const ExpenseCategoryPage = lazy(() => import("../features/expense-categories/ExpenseCategoryPage"))
// const ExpensePage = lazy(() => import("../features/expenses/ExpensePage"))



/* ================= MASTER / REFERENCE ================= */
const AuditLogPage = lazy(() => import("../features/audit-log/AuditLogPage"))

/* ================= FALLBACK ================= */
function Loader() {
  return (
    <div className="p-10 text-center text-[var(--color-text-muted)]">
      Loading...
    </div>
  )
}

function NotFound() {
  return (
    <div className="p-10 text-center">
      <h1 className="text-xl font-semibold">404 - Page not found</h1>
    </div>
  )
}

/* ================= ROUTES ================= */
export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>

        {/* PUBLIC */}
        <Route path="/login" element={<LoginPage />} />

        {/* PROTECTED */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          {/* ROOT REDIRECT */}
          <Route index element={<Navigate to="/brands" replace />} />

          {/* CATALOG */}
          <Route path="brands" element={<BrandPage />} />
          <Route path="categories" element={<CategoryPage />} />
          <Route path="models" element={<ModelPage />} />

          {/* PRODUCTS */}
          <Route path="products" element={<ProductPage />} />
          <Route path="variants" element={<VariantPage />} />
          <Route path="items" element={<ItemPage />} />

          {/* ATTRIBUTES */}
          <Route path="attributes" element={<AttributePage />} />
          <Route path="attribute-options" element={<AttributeOptionPage />} />

          {/* CRM */}
          <Route path="customers" element={<CustomerPage />} />
          <Route path="customer-notes" element={<CustomerNotesPage />} />
           <Route path="balance-sheet" element={<BalanceSheetPage />} />

          {/* VENDORS */}
          <Route path="vendors" element={<VendorPage />} />

          {/* EMPLOYEES */}
          {/* <Route path="employees" element={<EmployeePage />} />
          <Route path="attendance" element={<AttendancePage />} /> */}

          {/* PURCHASES */}
          <Route path="purchases" element={<PurchasePage />} />

          {/* SALES */}
          <Route path="sales" element={<SalePage />} />

          {/* INVOICES */}
          <Route path="invoices" element={<InvoicePage />} />
          <Route path="invoice-communications" element={<InvoiceCommunicationsPage />} />

          {/* REPORTS & ORDERS */}
          <Route path="customer-orders" element={<CustomerOrderPage />} />
          <Route path="order-book" element={<OrderBookPage />} />
          <Route path="stock-summary" element={<StockSummaryPage />} />
          {/* <Route path="daily-sales" element={<DailySalesPage />} /> */}
          {/* <Route path="profit-loss" element={<ProfitLossPage />} /> */}

          {/* EXPENSES */}
          {/* <Route path="expense-categories" element={<ExpenseCategoryPage />} /> */}
          {/* <Route path="expenses" element={<ExpensePage />} /> */}

         

          {/* MASTER / REFERENCE */}
          <Route path="audit-logs" element={<AuditLogPage />} />

        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<NotFound />} />

      </Routes>
    </Suspense>
  )
}