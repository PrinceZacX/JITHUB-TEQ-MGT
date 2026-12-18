# ERP Full Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a complete, production-ready ERP system with all modules fully functional - authentication, organisation management, finance, customers, sales, procurement, inventory, service desk, reports, and AI intelligence.

**Architecture:** Next.js 14 App Router with Better Auth, Drizzle ORM, PostgreSQL (Neon), Tailwind CSS, shadcn/ui components. Server actions for mutations, API routes for external integrations.

**Tech Stack:** Next.js 14, TypeScript, Better Auth, Drizzle ORM, pg, framer-motion, lucide-react, Tailwind CSS, Vitest, Playwright

---

## Phase 2: Complete Functional Implementation

### Task 1: Initialize Next.js Project

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `next.config.mjs`
- Create: `tailwind.config.ts`
- Create: `postcss.config.js`
- Create: `.env.example`
- Create: `app/layout.tsx`
- Create: `app/globals.css`
- Create: `lib/db/index.ts`
- Create: `lib/db/schema.ts`
- Create: `lib/auth.ts`
- Create: `lib/permissions.ts`
- Create: `components/navigation/NavigationConfig.ts`

**Step 1: Create package.json**

```json
{
  "name": "jithub-teq-mgt",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "typecheck": "tsc --noEmit",
    "test": "node --test \"tests/*.test.mjs\"",
    "db:generate": "drizzle-kit generate",
    "db:push": "drizzle-kit push"
  },
  "dependencies": {
    "@better-auth/drizzle-adapter": "^0.1.0",
    "better-auth": "^1.0.0",
    "drizzle-orm": "^0.30.0",
    "next": "14.2.35",
    "pg": "^8.23.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "framer-motion": "^10.0.0",
    "lucide-react": "^0.300.0",
    "zod": "^3.22.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.0.0"
  },
  "devDependencies": {
    "@types/node": "^20",
    "@types/pg": "^8.11.0",
    "@types/react": "^18",
    "@types/react-dom": "^18",
    "autoprefixer": "^10.4.19",
    "drizzle-kit": "^0.20.0",
    "postcss": "^8.4.39",
    "tailwindcss": "^3.4.6",
    "typescript": "5.5.4"
  }
}
```

**Step 2: Run pnpm install**

Run: `pnpm install`
Expected: Dependencies installed successfully

**Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

**Step 4: Create next.config.mjs**

```javascript
import withNextra from 'nextra/with-nextra.mjs';

const nextConfig = {
  reactStrictMode: true,
};

export default withNextra(nextConfig);
```

**Step 5: Commit**

```bash
git add package.json tsconfig.json next.config.mjs tailwind.config.ts postcss.config.js .env.example
git commit -m "chore: initialize Next.js project structure"
```

---

### Task 2: Set Up Database Schema

**Files:**
- Create: `lib/db/index.ts`
- Create: `lib/db/schema.ts` (46 tables from subagent report)
- Create: `drizzle.config.ts`

**Step 1: Create lib/db/index.ts**

Create database pool with SSL configuration, connection timeout, and pool settings.

**Step 2: Create lib/db/schema.ts**

Define all 46 tables:
- Auth: user, session, account, verification
- Multi-business: businesses, businessMemberships
- Customers: customers, catalogueItems
- Finance: invoices, invoiceItems, payments, paymentAllocations, receipts, refunds, expenses, documentSequences, auditLogs
- Procurement: suppliers, warehouses, items, taxRates, stockMovements, stockLevels, purchaseOrders, purchaseOrderLines, goodsReceipts, goodsReceiptLines, purchaseReturns, purchaseReturnLines
- Credit Notes: creditNotes, creditNoteItems
- Sales: quotations, quotationItems, salesOrders, salesOrderItems, stockReservations
- Costing: costingLayers, valuationGroups
- Service Desk: serviceTickets, serviceTicketComments, serviceTicketEvents, serviceTicketAttachments, serviceLevelPolicies, businessInvitations
- Org: branches, departments

**Step 3: Commit**

```bash
git add lib/db/index.ts lib/db/schema.ts drizzle.config.ts
git commit -m "feat(db): define complete database schema with 46 tables"
```

---

### Task 3: Implement Authentication

**Files:**
- Create: `lib/auth.ts`
- Create: `app/sign-in/page.tsx`
- Create: `app/api/auth/[...all]/route.ts`

**Step 1: Create lib/auth.ts**

Configure Better Auth with Drizzle adapter, email/password, session management.

**Step 2: Create sign-in page**

Build sign-in form with email/password fields, validation, error handling.

**Step 3: Create auth API route**

Better Auth handler route for sign-in, sign-out, session, etc.

**Step 4: Test login**

Verify login with `isaacasiire@gmail.com` / `TempPass2026!` returns 200

**Step 5: Commit**

```bash
git add lib/auth.ts app/sign-in/page.tsx app/api/auth/[...all]/route.ts
git commit -m "feat(auth): implement Better Auth with email/password login"
```

---

### Task 4: Implement Navigation System

**Files:**
- Modify: `components/navigation/MobileSidebarNav.tsx` (exists)
- Create: `components/navigation/DesktopSidebar.tsx`
- Create: `components/navigation/TabletNavRail.tsx`
- Create: `components/navigation/UnifiedNavigation.tsx`
- Create: `components/navigation/NavigationConfig.ts`
- Create: `components/navigation/SearchOverlay.tsx`

**Step 1: Create NavigationConfig.ts**

Define all navigation items with groups, permissions, icons, mobile priorities.

**Step 2: Create DesktopSidebar.tsx**

Desktop sidebar navigation with permission-filtered items.

**Step 3: Create TabletNavRail.tsx**

Tablet navigation rail.

**Step 4: Create UnifiedNavigation.tsx**

Responsive navigation that switches between mobile/tablet/desktop.

**Step 5: Commit**

```bash
git add components/navigation/*.tsx components/navigation/*.ts
git commit -m "feat(nav): implement responsive navigation system"
```

---

### Task 5: Implement Dashboard

**Files:**
- Create: `app/page.tsx`
- Create: `app/actions/finance.ts` (getDashboardData)
- Create: `components/dashboard.tsx`

**Step 1: Create getDashboardData server action**

Query dashboard data with concurrent database calls using Promise.all.

**Step 2: Create dashboard page**

Render dashboard with metric cards, recent activity, navigation.

**Step 3: Commit**

```bash
git add app/page.tsx app/actions/finance.ts components/dashboard.tsx
git commit -m "feat(dashboard): implement dashboard with business data"
```

---

### Task 6: Implement Finance Module

**Files:**
- Create: `app/invoices/page.tsx`
- Create: `app/invoices/route.ts` (API)
- Create: `app/actions/invoice.ts`
- Create: `app/receipts/page.tsx`
- Create: `app/payments/page.tsx`
- Create: `app/expenses/page.tsx`

**Step 1: Create invoice CRUD**

List, create, view invoices with database operations.

**Step 2: Create receipts**

Issue receipts linked to payments.

**Step 3: Create payments**

Record payments with allocation to invoices.

**Step 4: Create expenses**

Record business expenses.

**Step 5: Commit**

```bash
git add app/invoices/ app/receipts/ app/payments/ app/expenses/ app/actions/invoice.ts
git commit -m "feat(finance): implement invoices, receipts, payments, expenses"
```

---

### Task 7: Implement Customer & CRM Module

**Files:**
- Create: `app/customers/page.tsx`
- Create: `app/customers/route.ts`
- Create: `app/actions/customer.ts`

**Step 1: Create customer CRUD**

List, create, view, edit customers.

**Step 2: Commit**

```bash
git add app/customers/ app/actions/customer.ts
git commit -m "feat(crm): implement customer management"
```

---

### Task 8: Implement Procurement & Suppliers Module

**Files:**
- Create: `app/suppliers/page.tsx`
- Create: `app/purchase-orders/page.tsx`
- Create: `app/actions/purchase.ts`
- Create: `app/actions/supplier.ts`

**Step 1: Create supplier management**

List, create, view suppliers with credit terms.

**Step 2: Create purchase orders**

Create POs, link to suppliers, manage line items.

**Step 3: Commit**

```bash
git add app/suppliers/ app/purchase-orders/ app/actions/purchase.ts app/actions/supplier.ts
git commit -m "feat(procurement): implement suppliers and purchase orders"
```

---

### Task 9: Implement Inventory & Warehouses Module

**Files:**
- Create: `app/warehouses/page.tsx`
- Create: `app/items/page.tsx`
- Create: `app/stock-movements/page.tsx`
- Create: `app/actions/inventory.ts`

**Step 1: Create warehouse management**

List warehouses, default warehouse selection.

**Step 2: Create item catalogue**

Items with SKU, barcode, UOM, pricing, reorder levels.

**Step 3: Create stock movements**

Auditable stock ledger with in/out/adjustment.

**Step 4: Commit**

```bash
git add app/warehouses/ app/items/ app/stock-movements/ app/actions/inventory.ts
git commit -m "feat(inventory): implement warehouses, items, stock movements"
```

---

### Task 10: Implement Service Desk Module

**Files:**
- Create: `app/service-desk/page.tsx`
- Create: `app/service-desk/tickets/page.tsx`
- Create: `app/actions/service-desk.ts`

**Step 1: Create ticket management**

Create, view, update, close service tickets with SLA tracking.

**Step 2: Commit**

```bash
git add app/service-desk/ app/actions/service-desk.ts
git commit -m "feat(service-desk): implement ticket management"
```

---

### Task 11: Implement Organisation & Admin Module

**Files:**
- Create: `app/business/page.tsx`
- Create: `app/business/members/page.tsx`
- Create: `app/platform/page.tsx`
- Create: `app/actions/organisation.ts`

**Step 1: Create business management**

Create/edit business details, currency, timezone.

**Step 2: Create membership management**

Invite users, assign roles, manage permissions.

**Step 3: Create branches and departments**

Org hierarchy management.

**Step 4: Commit**

```bash
git add app/business/ app/platform/ app/actions/organisation.ts
git commit -m "feat(org): implement business, members, branches, departments"
```

---

### Task 12: Implement Reports & Analytics Module

**Files:**
- Create: `app/reports/page.tsx`
- Create: `app/actions/reports.ts`

**Step 1: Create financial reports**

Trial balance, profit & loss, cash flow.

**Step 2: Commit**

```bash
git add app/reports/ app/actions/reports.ts
git commit -m "feat(reports): implement financial reporting"
```

---

## Phase 3: Automated Testing

### Task 13: Write Unit Tests

**Files:**
- Create: `tests/unit-permissions.test.mjs`
- Create: `tests/unit-auth.test.mjs`
- Create: `tests/unit-finance.test.mjs`

**Step 1: Write permission unit tests**

Test roleHasPermission, defaultRole, role hierarchy.

**Step 2: Write auth unit tests**

Test login, logout, session validation.

**Step 3: Write finance unit tests**

Test money calculations, invoice totals, payment allocations.

**Step 4: Run tests**

Run: `pnpm test`
Expected: All tests pass

**Step 5: Commit**

```bash
git add tests/unit-*.test.mjs
git commit -m "test: add unit tests for permissions, auth, finance"
```

---

### Task 14: Write API Integration Tests

**Files:**
- Create: `tests/api-invoices.test.mjs`
- Create: `tests/api-customers.test.mjs`
- Create: `tests/api-purchase-orders.test.mjs`

**Step 1: Write invoice API tests**

Test CRUD operations, validation, error responses.

**Step 2: Write customer API tests**

Test CRUD operations, search, filtering.

**Step 3: Write purchase order API tests**

Test PO creation, approval workflow.

**Step 4: Run tests**

Run: `pnpm test`
Expected: All tests pass

**Step 5: Commit**

```bash
git add tests/api-*.test.mjs
git commit -m "test: add API integration tests"
```

---

### Task 15: Write RBAC Tests

**Files:**
- Create: `tests/rbac.test.mjs`

**Step 1: Write role-based access tests**

Test that users can only access permitted modules.

**Step 2: Test tenant isolation**

Test that users can't access other businesses' data.

**Step 3: Run tests**

Run: `pnpm test`
Expected: All tests pass

**Step 4: Commit**

```bash
git add tests/rbac.test.mjs
git commit -m "test: add RBAC and tenant isolation tests"
```

---

## Phase 4: Cross-Module Workflows

### Task 16: Test Procurement → Inventory Workflow

**Files:**
- Create: `tests/workflow-procurement-inventory.test.mjs`

**Step 1: Create PO → Goods Receipt → Stock Movement**

Test that receiving goods updates stock levels.

**Step 2: Run test**

Expected: Stock levels updated correctly

**Step 3: Commit**

```bash
git add tests/workflow-procurement-inventory.test.mjs
git commit -m "test: add procurement to inventory workflow test"
```

---

### Task 17: Test Sales → Payment Workflow

**Files:**
- Create: `tests/workflow-sales-payment.test.mjs`

**Step 1: Create Invoice → Payment → Receipt**

Test that payments allocate to invoices and receipts are issued.

**Step 2: Run test**

Expected: Payment allocation and receipt generation work

**Step 3: Commit**

```bash
git add tests/workflow-sales-payment.test.mjs
git commit -m "test: add sales to payment workflow test"
```

---

### Task 18: Test Quotation → Sales Order Workflow

**Files:**
- Create: `tests/workflow-quotation-sales-order.test.mjs`

**Step 1: Create Quotation → Convert to Sales Order**

Test that accepted quotations convert to sales orders.

**Step 2: Run test**

Expected: Conversion preserves line items and pricing

**Step 3: Commit**

```bash
git add tests/workflow-quotation-sales-order.test.mjs
git commit -m "test: add quotation to sales order workflow test"
```

---

## Phase 5: System Quality Dashboard

### Task 19: Implement System Quality & Health Page

**Files:**
- Create: `app/platform/system-quality/page.tsx`
- Create: `app/actions/system-quality.ts`

**Step 1: Create quality dashboard**

Display module status, test results, database integrity, security verification.

**Step 2: Commit**

```bash
git add app/platform/system-quality/ app/actions/system-quality.ts
git commit -m "feat(admin): implement system quality dashboard"
```

---

## Phase 6: Performance

### Task 20: Optimize Performance

**Files:**
- Modify: Various action files for concurrent queries
- Modify: Various page files for loading optimization

**Step 1: Audit API response times**

Identify slow queries and pages.

**Step 2: Optimize database queries**

Add indexes, use concurrent queries, implement caching.

**Step 3: Commit**

```bash
git commit -m "perf: optimize database queries and page load times"
```

---

## Phase 7: GitHub and Deployment

### Task 21: Initialize Git and Commit All Work

**Files:**
- All project files

**Step 1: Initialize git repo**

```bash
git init
git add .
git commit -m "init: initial ERP implementation"
```

**Step 2: Create feature branches**

```bash
git checkout -b feat/erp-core-foundation
```

**Step 3: Commit phase by phase**

Each phase gets its own commit with descriptive message.

---

## Execution Instructions

Start with Task 1. Complete each task fully (including tests and commits) before moving to the next task. After each task, verify with TypeScript typecheck and tests.