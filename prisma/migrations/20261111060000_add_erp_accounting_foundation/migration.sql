-- Basma ERP accounting foundation: chart of accounts and fiscal periods.
-- Safe additive migration; existing business tables and records are untouched.
CREATE TYPE "ErpAccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');
CREATE TYPE "ErpAccountNormalBalance" AS ENUM ('DEBIT', 'CREDIT');
CREATE TYPE "ErpFiscalYearStatus" AS ENUM ('OPEN', 'CLOSED');
CREATE TYPE "ErpFiscalPeriodStatus" AS ENUM ('OPEN', 'CLOSED');

CREATE TABLE "ErpChartAccount" (
  "id" TEXT NOT NULL,
  "code" VARCHAR(30) NOT NULL,
  "nameAr" VARCHAR(180) NOT NULL,
  "nameEn" VARCHAR(180),
  "accountType" "ErpAccountType" NOT NULL,
  "normalBalance" "ErpAccountNormalBalance" NOT NULL,
  "parentId" TEXT,
  "isPosting" BOOLEAN NOT NULL DEFAULT true,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "description" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpChartAccount_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ErpChartAccount_code_key" ON "ErpChartAccount"("code");
CREATE INDEX "ErpChartAccount_parentId_idx" ON "ErpChartAccount"("parentId");
CREATE INDEX "ErpChartAccount_accountType_isActive_idx" ON "ErpChartAccount"("accountType", "isActive");
ALTER TABLE "ErpChartAccount" ADD CONSTRAINT "ErpChartAccount_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "ErpChartAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE TABLE "ErpFiscalYear" (
  "id" TEXT NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "status" "ErpFiscalYearStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpFiscalYear_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ErpFiscalYear_startDate_endDate_key" ON "ErpFiscalYear"("startDate", "endDate");
CREATE INDEX "ErpFiscalYear_status_startDate_idx" ON "ErpFiscalYear"("status", "startDate");

CREATE TABLE "ErpFiscalPeriod" (
  "id" TEXT NOT NULL,
  "fiscalYearId" TEXT NOT NULL,
  "periodNumber" INTEGER NOT NULL,
  "name" VARCHAR(100) NOT NULL,
  "startDate" DATE NOT NULL,
  "endDate" DATE NOT NULL,
  "status" "ErpFiscalPeriodStatus" NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ErpFiscalPeriod_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ErpFiscalPeriod_fiscalYearId_periodNumber_key" ON "ErpFiscalPeriod"("fiscalYearId", "periodNumber");
CREATE INDEX "ErpFiscalPeriod_startDate_endDate_status_idx" ON "ErpFiscalPeriod"("startDate", "endDate", "status");
ALTER TABLE "ErpFiscalPeriod" ADD CONSTRAINT "ErpFiscalPeriod_fiscalYearId_fkey" FOREIGN KEY ("fiscalYearId") REFERENCES "ErpFiscalYear"("id") ON DELETE CASCADE ON UPDATE CASCADE;

INSERT INTO "ErpPermission" ("id", "code", "module", "action", "description") VALUES
  ('perm_finance_view', 'finance.view', 'finance', 'view', 'عرض النظام المالي'),
  ('perm_finance_accounts_manage', 'finance.accounts.manage', 'finance', 'manage_accounts', 'إدارة دليل الحسابات'),
  ('perm_finance_periods_manage', 'finance.periods.manage', 'finance', 'manage_periods', 'إدارة السنوات والفترات المالية')
ON CONFLICT ("code") DO NOTHING;

-- Starter Egyptian real-estate chart of accounts (editable by finance admins).
INSERT INTO "ErpChartAccount" ("id", "code", "nameAr", "nameEn", "accountType", "normalBalance", "isPosting", "isActive", "createdAt", "updatedAt") VALUES
('coa_1000', '1000', 'الأصول', 'Assets', 'ASSET', 'DEBIT', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_2000', '2000', 'الخصوم', 'Liabilities', 'LIABILITY', 'CREDIT', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_3000', '3000', 'حقوق الملكية', 'Equity', 'EQUITY', 'CREDIT', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_4000', '4000', 'الإيرادات', 'Revenue', 'REVENUE', 'CREDIT', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5000', '5000', 'المصروفات', 'Expenses', 'EXPENSE', 'DEBIT', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "ErpChartAccount" ("id", "code", "nameAr", "nameEn", "accountType", "normalBalance", "parentId", "isPosting", "isActive", "createdAt", "updatedAt") VALUES
('coa_1100', '1100', 'النقدية وما في حكمها', 'Cash and cash equivalents', 'ASSET', 'DEBIT', 'coa_1000', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1200', '1200', 'العملاء والمدينون', 'Receivables', 'ASSET', 'DEBIT', 'coa_1000', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1300', '1300', 'الأصول الثابتة', 'Fixed assets', 'ASSET', 'DEBIT', 'coa_1000', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_2100', '2100', 'الموردون والدائنون', 'Payables', 'LIABILITY', 'CREDIT', 'coa_2000', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_2200', '2200', 'مستحقات العملاء', 'Customer liabilities', 'LIABILITY', 'CREDIT', 'coa_2000', false, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_3100', '3100', 'رأس المال', 'Capital', 'EQUITY', 'CREDIT', 'coa_3000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_3200', '3200', 'الأرباح المحتجزة', 'Retained earnings', 'EQUITY', 'CREDIT', 'coa_3000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_4100', '4100', 'إيرادات بيع العقارات', 'Property sales revenue', 'REVENUE', 'CREDIT', 'coa_4000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_4200', '4200', 'إيرادات الإيجارات', 'Rental revenue', 'REVENUE', 'CREDIT', 'coa_4000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_4300', '4300', 'إيرادات أخرى', 'Other revenue', 'REVENUE', 'CREDIT', 'coa_4000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5100', '5100', 'تكلفة المبيعات والمشروعات', 'Cost of sales and projects', 'EXPENSE', 'DEBIT', 'coa_5000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5200', '5200', 'الرواتب والأجور', 'Salaries and wages', 'EXPENSE', 'DEBIT', 'coa_5000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5300', '5300', 'التسويق والإعلان', 'Marketing and advertising', 'EXPENSE', 'DEBIT', 'coa_5000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5400', '5400', 'الإيجارات والمرافق', 'Rent and utilities', 'EXPENSE', 'DEBIT', 'coa_5000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_5500', '5500', 'مصروفات إدارية وعمومية', 'General and administrative', 'EXPENSE', 'DEBIT', 'coa_5000', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "ErpChartAccount" ("id", "code", "nameAr", "nameEn", "accountType", "normalBalance", "parentId", "isPosting", "isActive", "createdAt", "updatedAt") VALUES
('coa_1110', '1110', 'الخزينة', 'Cash on hand', 'ASSET', 'DEBIT', 'coa_1100', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1120', '1120', 'البنوك', 'Bank accounts', 'ASSET', 'DEBIT', 'coa_1100', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1210', '1210', 'عملاء العقود', 'Contract customers', 'ASSET', 'DEBIT', 'coa_1200', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1220', '1220', 'أوراق قبض', 'Notes receivable', 'ASSET', 'DEBIT', 'coa_1200', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_1310', '1310', 'أثاث وتجهيزات', 'Furniture and equipment', 'ASSET', 'DEBIT', 'coa_1300', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_2110', '2110', 'موردون', 'Suppliers', 'LIABILITY', 'CREDIT', 'coa_2100', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('coa_2210', '2210', 'مقدمات حجز العملاء', 'Customer booking deposits', 'LIABILITY', 'CREDIT', 'coa_2200', true, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;
