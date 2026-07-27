# CODEX TASK BRIEF — Build “Bơ Store”

## Objective

Build a production-quality Vietnamese retail, inventory, packing/production, and finance management app for a fresh-avocado store. The app must manage saleable products, packaging materials, BOMs, batch inventory, FEFO allocation, wastage, stocktakes, debts, cash flow, profit, audit logs, and operational reports.

This file is the single source of truth. Read it completely before editing code. If the repository already contains a partial implementation, inspect it and continue from the current state. Do not reset, replace, or discard working code.

## Context

- Business: one Vietnamese store selling fresh avocados.
- Scale: one store, one warehouse, two to five users.
- Roles: owner/admin, cashier, warehouse.
- The store purchases fresh avocado, supporting ingredients, and packaging materials, then makes drinks to order.
- The standard saleable output is one prepared cup (`ly`), not raw avocado by kg.
- Packing can consume:
  - Fresh avocado products tracked by batch, expiry, ripeness, and FEFO.
  - Non-sale packaging materials such as cartons, trays, bags, labels, and tape.
- All stock changes must be traceable through append-only movement ledgers.
- Currency: VND without decimal places.
- Weight: kg with two decimal places.
- UI language: Vietnamese only.
- Code, identifiers, SQL names, and comments: English.

## Target state

The project is complete when:

- `npm install`, `npm run dev`, `npm test`, `npm run build`, and `npm run seed` work.
- A fresh Supabase project can run all migrations and the idempotent seed.
- All modules in this document are functional with demo data.
- Product, material, BOM, purchasing, production/packing, POS, inventory, finance, dashboard, reporting, and administration flows work end to end.
- Every stock mutation is atomic and creates the appropriate ledger entry.
- FEFO and monthly wastage reconciliation reproduce the formulas in this document.
- The app is installable as a PWA and usable on desktop and mobile.
- The Vietnamese README lets a non-technical user configure Supabase and deploy to Vercel.

## Scope and working rules

- Work only inside this repository.
- Use the existing project structure and dependencies where possible.
- Organize code by feature, not only by technical layer.
- Keep business rules outside React components.
- Validate every mutation at the server boundary.
- Use Server Actions or route handlers for server entry points.
- Use Postgres functions/RPC for multi-table transactional operations.
- Keep the Supabase service-role key on the server only.
- Never commit secrets or real credentials.
- Do not add features outside this document.
- Do not add dark mode, i18n frameworks, multi-branch logic, payroll, CRM, e-commerce storefront, or accounting integrations.
- Do not silently alter an existing migration.
- Do not delete user files or unrelated changes.

## Human review gates

Stop and ask before:

- Deleting any file.
- Adding a dependency not explicitly allowed below.
- Changing a migration that has already been applied.
- Replacing a major architecture decision.
- Adding a new external service.
- Making a destructive database operation.
- Expanding beyond one store and one warehouse.

If an error cannot be resolved after three materially different attempts, stop and report the evidence and blocker.

## Fixed technology stack

- Next.js 14+ App Router with TypeScript strict mode.
- React Server Components by default.
- Tailwind CSS.
- Supabase Postgres.
- `@supabase/supabase-js` and `@supabase/ssr`.
- Supabase Auth with email and password.
- Recharts for charts.
- Zod for server-side input validation.
- Vitest for unit tests.
- PWA manifest and service worker.
- No UI component library.
- Use accessible inline SVG icons or one consistent existing icon solution. Do not use emoji as structural icons.

## Architecture decisions

- Project structure: feature-first.
- Application shape: full-stack Next.js monolith.
- Data access: repositories/services called only from server code.
- Authentication: Supabase Auth cookie-based SSR.
- Authorization: app profile plus role checks on every protected mutation.
- Database security: RLS on every public table and explicit grants.
- Browser writes: forbidden for business tables.
- Real-time: not required initially.
- Transaction boundary: Postgres RPC for receiving goods, production completion, POS checkout, returns, wastage, stocktake close, and debt payment.
- Error handling: typed domain errors mapped to clear Vietnamese messages.
- Inventory truth:
  - `stock_movements` is the source of truth for saleable products.
  - `material_stock_movements` is the source of truth for materials.
  - Cached remaining quantities may exist for FEFO performance but must update in the same transaction as the ledger.

## Core business concepts

### Products

Products are menu items sold to customers by cup.

- Every demo product is `made_to_order`.
- Standard sale unit: `ly`.
- A product has a serving size such as `400 ml` or `500 ml`.
- Products do not hold raw-material stock.
- A completed sale consumes ingredients and packaging through the active BOM.
- Product COGS is the sum of the actual material-batch costs consumed for that cup.

### Materials

Materials include every purchased input:

- Main ingredient: fresh avocado.
- Supporting ingredients: condensed milk, fresh milk, coconut milk, coffee, durian, cacao, fruit, whey, sugar syrup, and ice.
- Packaging: 400/500 ml cup, lid, straw, and spoon.

Materials are not shown as saleable products on the POS grid. Perishable ingredients are batch/expiry tracked and issued by FEFO. Avocado also tracks ripeness. Packaging tracks quantity and minimum stock.

### BOM

A Bill of Materials defines the standard inputs required to produce a packed product.

- One product may have multiple BOM versions.
- Only one BOM version may be active for a product on a given effective date.
- A BOM has an output quantity and a list of components.
- A component is either a product or a material, never both.
- Product components are issued by FEFO.
- Each line has standard quantity and optional allowed process-wastage percent.
- Editing an active BOM creates a new version; historical production keeps its original BOM snapshot.

### Production/packing

A made-to-order sale converts materials into a cup product. The POS checkout transaction is the primary production event.

- Read the BOM version effective at the sale time.
- Scale requirements by number of cups.
- Issue perishable material batches by FEFO.
- Issue packaging stock.
- Store each consumed material batch against the sales-order item.
- Snapshot actual ingredient and packaging cost as product COGS.
- Write material `production_out` movements.
- Run order completion, stock consumption, cash/debt, and COGS writes in one transaction.
- Production orders remain optional for pre-production/prep work but are not required for a normal cup sale.

## Database model

Use snake_case. Every business table must have `id uuid primary key default gen_random_uuid()` unless its identity is explicitly different. Add `created_at` and `updated_at` where records are editable. Add checks preventing negative quantities and monetary values.

### Authentication and settings

- `profiles`
  - `id` references `auth.users`.
  - `full_name`.
  - `role`: `admin | cashier | warehouse`.
  - `is_active`.
- `app_settings`
  - Singleton row.
  - `store_name`.
  - `expiry_alert_days`, default `2`.
  - `loyalty_amount_per_point`, default `10000`.

### Master data

- `units_of_measure`
  - `code` unique: seed `kg`, `qua`, `thung`, `cai`, `cuon`.
  - `name`.
  - `decimal_places`.
  - `is_active`.
- `item_categories`
  - `name`.
  - `applies_to`: `product | material | both`.
  - `is_active`.
- `products`
  - `sku` unique.
  - `name`.
  - `product_type`: `packed | resale`; demo drinks use `packed`.
  - `fulfillment_mode`: `made_to_order | stocked`; demo drinks use `made_to_order`.
  - `unit`: include `ly`; demo drinks use `ly`.
  - `serving_size`, for example `400 ml` or `500 ml`.
  - `category`.
  - `sale_price`.
  - `wholesale_price`.
  - `min_stock_alert`.
  - `wastage_norm_percent`.
  - `image_url`.
  - `is_active`.
- `materials`
  - `sku` unique.
  - `name`.
  - `category`.
  - `uom_code` references `units_of_measure`.
  - `min_stock_alert`.
  - `default_unit_cost`.
  - `track_by_batch`.
  - `material_type`: `ingredient | packaging | consumable`.
  - `requires_expiry`.
  - `tracks_ripeness`.
  - `is_active`.
- `suppliers`.
- `customers`
  - `name`, `phone`, `address`.
  - `type`: `retail | wholesale`.
  - `loyalty_points`.
  - `is_active`.

### Purchasing

- `purchase_orders`
  - `supplier_id`.
  - `status`: `draft | ordered | received | cancelled`.
  - `order_date`, `expected_date`, `note`.
  - `paid_amount`.
  - `created_by`.
- `purchase_order_items`
  - `purchase_order_id`.
  - Exactly one of `product_id` or `material_id`.
  - `qty`.
  - `unit_cost`.
- `batches`
  - Product batches.
  - `product_id`.
  - `purchase_order_id` nullable.
  - `production_order_id` nullable.
  - `batch_code` unique.
  - `received_date`, `expiry_date`.
  - `ripeness`: `xanh | gan_chin | chin`.
  - `unit_cost`.
  - `qty_received`, `qty_remaining`.
- `material_batches`
  - `material_id`.
  - `purchase_order_id` nullable.
  - `batch_code`.
  - `received_date`.
  - `expiry_date` nullable for non-perishable packaging.
  - `ripeness` nullable; required for avocado.
  - `unit_cost`.
  - `qty_received`, `qty_remaining`.

### BOM and production

- `boms`
  - `product_id` references a `packed` product.
  - `version` positive integer.
  - `status`: `draft | active | inactive`.
  - `output_qty` greater than zero.
  - `effective_from`.
  - `note`.
  - `created_by`, `approved_by`, `approved_at`.
  - Unique `(product_id, version)`.
- `bom_items`
  - `bom_id`.
  - Exactly one of `component_product_id` or `material_id`.
  - `qty` greater than zero for the BOM output quantity.
  - `process_wastage_percent`, default `0`.
  - `sequence`.
- `production_orders`
  - `code` unique.
  - `product_id`.
  - `bom_id`.
  - `status`: `draft | released | in_progress | completed | cancelled`.
  - `planned_qty`, `actual_qty`.
  - `planned_date`, `completed_at`.
  - `note`, `created_by`, `completed_by`.
- `production_consumptions`
  - `production_order_id`.
  - Exactly one of `product_id` or `material_id`.
  - `batch_id` nullable for product component.
  - `material_batch_id` nullable for material component.
  - `standard_qty`, `actual_qty`, `wastage_qty`.
  - `unit_cost`.

### Sales

- `sales_orders`
  - `code`.
  - `customer_id` nullable.
  - `channel`: `pos | online`.
  - `status`: `draft | confirmed | delivering | completed | returned | cancelled`.
  - `payment_method`: `cash | transfer | qr | cod | debt`.
  - `delivery_address`.
  - `discount`, `total`, `paid_amount`.
  - `created_by`, `created_at`.
- `sales_order_items`
  - `sales_order_id`, `product_id`.
  - `batch_id` nullable and unused for made-to-order cups.
  - `qty`, `unit_price`.
  - `unit_cost` snapshot.
- `sales_order_item_consumptions`
  - `sales_order_item_id`.
  - `material_id`, `material_batch_id`.
  - `qty`, `unit_cost`.
  - Provides traceability from each sold cup to the ingredient/material batches consumed.

### Inventory ledgers

- `stock_movements`
  - Product inventory ledger.
  - `product_id`, `batch_id`.
  - `type`: `purchase_in | production_in | production_out | sale_out | return_in | wastage_out | adjust_in | adjust_out | supplier_return_out`.
  - `qty`, `reason`, `ref_table`, `ref_id`, `created_by`, `created_at`.
- `material_stock_movements`
  - Material inventory ledger.
  - `material_id`, `material_batch_id` nullable.
  - `type`: `purchase_in | production_out | adjust_in | adjust_out | supplier_return_out`.
  - `qty`, `reason`, `ref_table`, `ref_id`, `created_by`, `created_at`.
- `wastage_records`
  - Product/batch wastage.
  - `reason`: `hu | dap | mat | khac`.
- `production_wastage_records`
  - Production order, component or output, quantity, reason, and cost.
- `stocktakes`
  - `period`, `stocktake_date`.
  - `status`: `open | closed`.
- `stocktake_items`
  - Product counts.
- `material_stocktake_items`
  - Material counts.

### Finance and audit

- `cash_transactions`
  - `type`: `thu | chi`.
  - `account`: `cash | bank`.
  - `amount`.
  - `category`: `ban_hang | mua_hang | san_xuat | mat_bang | nhan_cong | van_chuyen | khac`.
  - References and note.
- `debts`
  - `party_type`: `supplier | customer`.
  - `party_id`, `ref_table`, `ref_id`.
  - `original_amount`, `remaining_amount`, `due_date`.
  - `status`: `unpaid | partial | paid | overdue`.
- `debt_payments`
  - `debt_id`, `amount`, `payment_method`, `paid_at`, `created_by`.
- `audit_logs`
  - `user_id`, `action`, `table_name`, `record_id`.
  - `before`, `after`, `created_at`.

## Required database behavior

- Enable RLS on every public table.
- Grant access explicitly; do not assume new tables are exposed to the Data API.
- Anon users have no access to business tables.
- Authenticated browser clients may read only the minimum profile/session data required.
- All business data is accessed server-side.
- Add indexes for:
  - FEFO by product, expiry, received date, and remaining quantity.
  - Material availability.
  - Active BOM lookup by product and effective date.
  - Open production orders.
  - Product/material movement history.
  - Sales dates, purchase suppliers, open debt due dates, wastage month, and audit dates.
- Use row locking when allocating FEFO stock.
- Prevent concurrent checkout or production completion from consuming the same remaining quantity.
- Historical sales and production costs must never be recalculated from current master prices.

## Modules to build in this order

### 00. Process map

Create `/quy-trinh`.

- Visualize the complete operational flow.
- Show actors, inputs, outputs, ledgers, FEFO, BOM, production, finance, stocktake, reconciliation, and reporting.
- Use semantic HTML, readable mobile flow, and accessible labels.

### 01. Authentication, roles, and Master Data

- Login page.
- Route protection:
  - Admin: all modules.
  - Cashier: POS, customers, own sales.
  - Warehouse: purchasing, production, inventory.
- Master Data home screen with cards and counts.
- CRUD screens:
  - Products.
  - Materials.
  - Units of measure.
  - Categories.
  - Suppliers.
  - Customers.
  - Users, admin only.
- Product form includes product type and wastage norm.
- Material form includes unit, batch tracking, default cost, and minimum stock.
- Search, filter, pagination, empty, loading, error, and disabled states.

### 02. BOM and packing/production

- BOM list grouped by finished product.
- Create draft BOM with output quantity.
- Add product or material components.
- Prevent the same component from being duplicated.
- Show calculated requirement for a requested production quantity.
- Activate BOM:
  - Admin only.
  - Deactivate the previous active version on the effective date.
  - Active BOM is immutable; changes create a new version.
- Production order:
  - Select finished product and active BOM.
  - Enter planned quantity.
  - Show standard product and material requirements.
  - Warn when stock is insufficient.
  - Release and start.
- Complete production:
  - Enter actual consumption, actual output, production wastage, ripeness, and expiry for finished batch.
  - Allocate product inputs by FEFO.
  - Reduce material stock.
  - Create finished-product batch and `production_in`.
  - Store actual costs and variances.
  - Execute atomically.
- Production order detail shows:
  - Standard versus actual input.
  - Planned versus actual output.
  - Yield percent.
  - Wastage quantity and value.
  - Full traceability from input batches to output batch.

### 03. Purchasing

- Create purchase order containing products and/or materials.
- Receive goods:
  - Accepted and rejected quantity per line.
  - Product: ripeness and expiry.
  - Material: batch code when batch-tracked.
- Confirm receipt atomically:
  - Create product/material batches.
  - Write the correct purchase-in ledger.
  - Create supplier debt or cash expense.
- Supplier return:
  - Select product or material batch.
  - Quantity and reason.
  - Write supplier-return movement.
  - Update supplier debt.

### 04. Sales

- Mobile-first POS; quantity means number of cups.
- Product grid, search, quantity/weight keypad, per-line discount, order discount.
- Customer lookup by phone.
- Loyalty: one point per `10.000 ₫`, configurable.
- On checkout, load the active BOM and scale it by cup quantity.
- Allocate perishable ingredients by FEFO; cashier never selects a material batch.
- Consume cups, lids, straws, spoons, and other packaging.
- Block sales when any required ingredient or packaging item is insufficient.
- Warn before consuming an expired ingredient batch.
- Payment: cash, transfer, QR, COD, or debt.
- Print-friendly A6 receipt.
- Online orders with delivery address and status flow.
- Returns:
  - Select original order and quantities.
  - Refund.
  - Return to stock when resellable.
  - Otherwise create wastage.
- Debt collection creates debt payment and cash transaction.

### 05. Inventory and reconciliation

- Unified inventory overview with separate product and material tabs.
- Product view:
  - Total quantity and cost value.
  - Batches, expiry, ripeness, source purchase/production.
- Material view:
  - Total quantity, cost value, batch status, minimum alert.
- Alerts:
  - Below minimum stock.
  - Product batch expiring within configurable days.
  - Materials required by released production but insufficient.
- Daily product wastage.
- Production wastage.
- Product and material stocktake.
- Closing a stocktake writes adjustment movements atomically.

Monthly product-wastage reconciliation, per product and calendar month:

```text
theoretical_closing =
  opening_stock
  + purchased_in
  + production_in
  - sold_out
  - production_out
  - other_out

actual_closing =
  month-end counted stock
  fallback: system stock

actual_wastage =
  theoretical_closing
  - actual_closing
  + recorded_wastage

wastage_percent =
  actual_wastage
  / (opening_stock + purchased_in + production_in)
  × 100
```

- Status `Đạt` when percent is less than or equal to the product norm.
- Status `Vượt định mức` when above.
- Show over-limit quantity and cost value.
- Table columns:
  - Product.
  - Opening.
  - Purchased.
  - Produced.
  - Sold.
  - Production consumption.
  - Other out.
  - Theoretical closing.
  - Actual closing.
  - Wastage.
  - Percent.
  - Norm.
  - Status.
- Export CSV.

### 06. Finance

- Cash book with filters and running account balance.
- Manual expenses.
- Supplier payables and customer receivables.
- Overdue highlighting.
- P&L by day and month:

```text
profit =
  sales revenue
  - sales COGS
  - production wastage cost
  - inventory wastage cost
  - operating expenses
```

- Production cost report:
  - Material cost.
  - Product-component cost.
  - Wastage cost.
  - Actual cost per output unit.
  - Standard versus actual variance.

### 07. Dashboard and reports

- Today: revenue, order count, gross profit.
- Low stock and expiring alerts.
- Production orders due or blocked by shortage.
- 30-day revenue chart.
- Top five products.
- Reports:
  - Revenue by day/month.
  - Product ranking.
  - Product inventory value.
  - Material inventory value.
  - Wastage summary.
  - Production yield and variance.
  - Material consumption.
  - Debt summary.
- Every report exports CSV.
- Charts have legends, exact-value tooltips, accessible colors, and a table or text summary.

### 08. Administration

- Audit log viewer, admin only.
- Settings.
- BOM approval permission.
- App/store configuration.

## UI and UX requirements

- All visible text must be Vietnamese.
- Use Be Vietnam Pro.
- Use a restrained fresh-produce operations palette:
  - Primary avocado green.
  - Neutral slate/cream surfaces.
  - Lime accent.
  - Amber warning.
  - Red danger.
- Use semantic design tokens, not scattered raw colors.
- Desktop:
  - Persistent sidebar.
  - Dense but readable tables.
- Mobile:
  - At most five top-level bottom-navigation items.
  - POS is optimized for one-handed use.
- Minimum touch target: 44 × 44 px.
- Visible keyboard focus.
- WCAG AA text contrast.
- Do not communicate status using color alone.
- Respect `prefers-reduced-motion`.
- Avoid horizontal page scrolling at 375 px.
- Use tabular figures for prices, quantities, and data columns.
- Every form field has a visible label and inline error.
- Every async mutation shows pending, success, and actionable failure feedback.
- Confirm destructive actions.
- Provide helpful empty states.

## Validation and invariants

- No negative quantity, price, cost, payment, or stock.
- Product weight supports two decimals.
- A BOM component references exactly one product or material.
- A purchase line references exactly one product or material.
- A production consumption references a valid component and valid batch when required.
- A packed product cannot be completed without an active BOM.
- Actual production output must be positive.
- Completing or cancelling a production order twice is impossible.
- Sales and production cannot consume more stock than available.
- Expired product consumption requires an explicit warning/override rule and audit entry.
- `qty_remaining` never differs from its ledger-derived value after a committed transaction.

## Demo and seed data

Create an idempotent `npm run seed` script using server credentials.

Accounts, password `Demo@123`:

- `admin@bostore.vn` — admin.
- `thungan@bostore.vn` — cashier.
- `kho@bostore.vn` — warehouse.

Seed:

- Eight fresh/retail products with realistic VND prices.
- Exactly ten demo cup products:
  - Sinh tố bơ truyền thống.
  - Sinh tố bơ sữa dừa.
  - Sinh tố bơ cà phê.
  - Bơ dầm sữa.
  - Bơ dầm sầu riêng.
  - Sinh tố bơ cacao.
  - Bơ kem dừa.
  - Sinh tố bơ xoài.
  - Sinh tố bơ chuối.
  - Sinh tố bơ protein.
- Seed the ingredients and packaging required by all ten BOMs, including avocado, dairy, fruit/flavor ingredients, ice, 400/500 ml cups, lids, straws, and spoons.
- Units and categories.
- One active BOM for each of the ten cup products, plus at least two historical BOM versions.
- Four suppliers.
- Eight customers.
- Last 30 days of realistic activity:
  - About ten purchase orders containing both products and materials.
  - Product and material batches.
  - At least six production orders with standard-versus-actual variance.
  - At least sixty sales orders across POS and online.
  - Two debt sales.
  - At least fifteen wastage records.
  - One closed month-end product/material stocktake.
  - Rent, labor, shipping, and production expenses.
- Last-month reconciliation:
  - At least one product `Vượt định mức`.
  - Several products `Đạt`.
- At least one production order blocked by insufficient material for demo alerts.

## Tests

At minimum, test:

- FEFO allocation across multiple batches.
- FEFO tie-breaker.
- Insufficient product stock.
- BOM requirement scaling.
- BOM component validation.
- Production cost calculation.
- Production completion rejects insufficient product/material stock.
- Monthly wastage reconciliation.
- Zero inbound denominator.
- Role authorization for one admin-only and one warehouse mutation.

Where practical, add database tests for transactional functions and concurrency-sensitive inventory allocation.

## Documentation and repository requirements

- `.env.example` with:
  - `NEXT_PUBLIC_SUPABASE_URL`.
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
  - `SUPABASE_SERVICE_ROLE_KEY`.
- Proper `.gitignore`.
- MIT `LICENSE`.
- Vietnamese `README.md` covering:
  - Requirements.
  - Local setup.
  - Creating a Supabase project.
  - Running migrations.
  - Running seed.
  - Starting development.
  - Demo accounts.
  - Deploying to Vercel.
  - BOM and production workflow.
- Never include real secrets.

## Execution order and checkpoints

Implement in this order:

1. Audit the current repository against this specification.
2. Produce a concise gap list and implementation plan.
3. Finish Foundation.
4. Implement modules 00 through 08 in order.
5. After each module:
   - Run relevant unit tests.
   - Run lint.
   - Run production build.
   - Start the app.
   - Verify primary desktop and mobile flows.
   - Update `/tien-do`.
   - Output `✅ Module NN done: <verified behavior>`.
6. Before claiming completion:
   - Run the full test suite.
   - Run production build.
   - Smoke-test all main routes.
   - Verify no secrets are tracked.
   - Verify a fresh setup using the README.

## Progress reporting

After each completed checkpoint, report:

```text
✅ <checkpoint>
- Implemented:
- Verified:
- Key files:
- Next:
```

Do not claim a module complete when it contains placeholder screens, fake mutations, missing transaction logic, or unverified database behavior.

## Final acceptance checklist

- [ ] Master Data includes products, materials, units, categories, suppliers, customers, and users.
- [ ] BOM supports versioning, effective dates, approval, product/material components, and scaling.
- [ ] Production consumes product batches by FEFO and materials from their ledger.
- [ ] Production creates a traceable finished-product batch.
- [ ] Purchasing receives products and materials.
- [ ] POS allocates sale batches by FEFO.
- [ ] Every product stock change writes `stock_movements`.
- [ ] Every material stock change writes `material_stock_movements`.
- [ ] Wastage and production variance are costed.
- [ ] Monthly reconciliation matches the specified formula.
- [ ] RLS is enabled on every public table.
- [ ] Service-role credentials never reach the browser.
- [ ] Vietnamese UI is responsive and accessible.
- [ ] PWA installation works.
- [ ] Seed data populates every major screen.
- [ ] Tests, lint, and build pass.
- [ ] README supports a fresh Supabase-to-Vercel setup.

Only stop when all acceptance items pass or a human-review gate is reached.
