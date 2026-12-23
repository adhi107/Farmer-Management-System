# RythuConnect – MongoDB Schema & Index Specification

## 1. Core Collections Overview

| Collection Name | Purpose | Primary / Unique Indexes | Compound & Geospatial Indexes |
| :--- | :--- | :--- | :--- |
| `tenants` | Geographic and business tenant entities | `tenant_id` (unique), `code` (unique) | `parent_tenant_id, type, status` |
| `users` | All system actors across roles | `phone` (unique), `email` (sparse unique) | `status, created_at` |
| `user_memberships`| Tenant-user authorization assignments | `user_id, tenant_id` (unique compound) | `role, status` |
| `farmer_profiles`| Agricultural profile, land, crops, verification | `user_id` (unique) | `tenant_id, verification_status`, `mandal_id, village_id` |
| `buyer_profiles` | Retail and wholesale buyer profiles | `user_id` (unique) | `tenant_id, buyer_type` |
| `business_profiles`| Institutional procurement, GST, FPO details | `gstin` (sparse unique), `tenant_id` (unique) | `verification_status` |
| `product_categories`| Master categories (Vegetables, Fruits, Grains, etc.) | `slug` (unique) | `parent_id, status` |
| `products` | Produce listed by farmers for sale | `slug` (unique per tenant) | `tenant_id, farmer_id, status`<br/>`tenant_id, category_id, status`<br/>`location.coordinates` (2dsphere) |
| `inventory_movements`| Immutable ledger of stock additions/subtractions | `movement_id` (unique) | `tenant_id, product_id, created_at`<br/>`reference_order_id` |
| `inventory_reservations`| Temporary lock during checkout lifecycle | `reservation_id` (unique) | `tenant_id, product_id, status`<br/>`expires_at` (TTL Index: expireAfterSeconds: 0) |
| `market_prices` | Agmarknet & yard rates for fair-price engine | `yard_id, commodity, date` (unique compound)| `commodity, state, district, date` |
| `orders` | Transaction records across buyers and farmers | `order_number` (unique) | `tenant_id, buyer_id, created_at`<br/>`tenant_id, farmer_id, status` |
| `payments` | Gateway transactions & UPI settlement records | `gateway_txn_id` (sparse unique) | `tenant_id, order_id, status` |
| `financial_ledger`| Immutable double-entry balance sheets | `ledger_entry_id` (unique) | `tenant_id, account_id, created_at` |
| `delivery_jobs` | Dispatch, transit, OTP proof of delivery | `job_number` (unique) | `order_id, delivery_partner_id, status` |
| `notifications` | Multichannel alerts (In-App, SMS, WhatsApp) | `_id` | `tenant_id, user_id, is_read, created_at` |
| `audit_logs` | Tamper-proof actor action trails | `_id` | `tenant_id, actor_id, created_at`<br/>`resource_type, resource_id` |

---

## 2. Critical MongoDB Index Definitions

```javascript
// Products Collection
db.products.createIndex({ tenant_id: 1, farmer_id: 1, status: 1 });
db.products.createIndex({ tenant_id: 1, category_id: 1, status: 1 });
db.products.createIndex({ "location.coordinates": "2dsphere" });
db.products.createIndex({ tenant_id: 1, status: 1, created_at: -1 });
db.products.createIndex({ name_en: "text", name_te: "text", description: "text" });

// Inventory Reservations (Atomic with Auto-Release via TTL)
db.inventory_reservations.createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 });
db.inventory_reservations.createIndex({ tenant_id: 1, product_id: 1, status: 1 });
db.inventory_reservations.createIndex({ order_id: 1 });

// Orders Collection
db.orders.createIndex({ order_number: 1 }, { unique: true });
db.orders.createIndex({ tenant_id: 1, buyer_id: 1, created_at: -1 });
db.orders.createIndex({ tenant_id: 1, farmer_id: 1, status: 1 });
db.orders.createIndex({ tenant_id: 1, status: 1, created_at: -1 });

// Audit Logs (Never Deleted, Indexed for Rapid Incident Forensics)
db.audit_logs.createIndex({ tenant_id: 1, actor_id: 1, created_at: -1 });
db.audit_logs.createIndex({ resource_type: 1, resource_id: 1, created_at: -1 });
```

