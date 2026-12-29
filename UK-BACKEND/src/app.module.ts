import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { PrismaModule } from './prisma/prisma.module';
import { HealthModule } from './modules/health/health.module';
import { AuthModule } from './modules/auth/auth.module';

import { AttributeModule } from './modules/attributes/attribute.module';
import { AttributeOptionModule } from './modules/attribute-options/attribute-option.module';
import { BrandModule } from './modules/brand/brand.module';
import { CategoryModule } from './modules/category/category.module';
import { CmsModule } from './modules/cms/cms.module';
import { CustomerModule } from './modules/customer/customer.module';
import { CitiesModule } from './modules/cities/cities.module';
import { ItemModule } from './modules/item/item.module';
import { ModelModule } from './modules/model/model.module';
import { ProductModule } from './modules/product/product.module';
import { VariantModule } from './modules/variant/variant.module';
import { VendorModule } from './modules/vendor/vendor.module';
import { PurchaseModule } from './modules/purchase/purchase.module';
import { SaleModule } from './modules/sale/sale.module';
import { StatesModule } from './modules/states/states.module';
import { CustomerOrdersModule } from './modules/customer-orders/customer-orders.module';

import { EmployeesModule } from './modules/employees/employees.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { StockSummaryModule } from './modules/stock-summary/stock-summary.module';
import { InvoicesModule } from './modules/invoices/invoices.module';
import { DailySalesModule } from './modules/daily-sales/daily-sales.module';
import { ProfitLossModule } from './modules/profit-loss/profit-loss.module';
import { CustomerNotesModule } from './modules/customer-notes/customer-notes.module';
import { ExpenseCategoriesModule } from './modules/expense-categories/expense-categories.module';
import { ExpensesModule } from './modules/other_expenses/expenses.module';
import { InvoiceCommunicationsModule } from './modules/invoice-communications/invoice-communications.module';
import { AuditLogModule } from './modules/audit-log/audit-log.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HealthModule,
    AuthModule,
    AuditLogModule,
    AttributeModule,
    AttributeOptionModule,
    BrandModule,
    CategoryModule,
    CmsModule,
    CustomerModule,
    CitiesModule,
    ItemModule,
    ModelModule,
    ProductModule,
    VariantModule,
    VendorModule,
    PurchaseModule,
    SaleModule,
    StatesModule,
    CustomerOrdersModule,
    EmployeesModule,
    AttendanceModule,
    StockSummaryModule,
    InvoicesModule,
    DailySalesModule,
    ProfitLossModule,
    CustomerNotesModule,
    ExpenseCategoriesModule,
    ExpensesModule,
    InvoiceCommunicationsModule,
  ],
})
export class AppModule {}